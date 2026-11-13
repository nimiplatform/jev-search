import type { NimiLocalAppIntegrationClient, NimiIntegrationProviderCall } from '@nimiplatform/sdk/app';
import type { SearchKeyStore } from '../host/search-host';
import { SEARCH_INTEGRATION_ID, SEARCH_OPERATIONS, SEARCH_PROVIDER_OPERATIONS, assertSearchLane } from '../src/lib/search-integration';
import { search, Search1ApiNotConfiguredError, type SearchParams } from '../src/lib/search1api';
import { describeFailure } from '../src/lib/failure';

type ProviderPort = Pick<NimiLocalAppIntegrationClient, 'registerProvider' | 'pollProvider' | 'completeProvider' | 'unregisterProvider'>;
/** A bounded non-AI PC service. It never starts nested Nimi inference. */
export function startSearchProvider(integration: ProviderPort, keyStore: SearchKeyStore, onFailure: (code: string) => void = () => {}) {
  let stopped = false;
  let targetRef: string | null = null;
  const active = new Map<string, AbortController>();
  async function handle(call: NimiIntegrationProviderCall) {
    const controller = new AbortController();
    try {
      if (stopped) return;
      if (active.size >= 32) throw Object.assign(new Error('Search is busy.'), { reasonCode: 'SEARCH_PROVIDER_BUSY' });
      active.set(call.callId, controller);
      const apiKey = (await keyStore.get())?.trim();
      controller.signal.throwIfAborted();
      let result: unknown;
      if (call.operation === SEARCH_OPERATIONS.status) result = { search1apiConfigured: !!apiKey };
      else if (call.operation === SEARCH_OPERATIONS.query) {
        if (!apiKey) throw new Search1ApiNotConfiguredError();
        const params = JSON.parse(call.inputJson) as SearchParams;
        assertSearchLane(params);
        result = { results: await search({ apiKey }, params, controller.signal) };
      } else throw Object.assign(new Error('Unknown search operation.'), { reasonCode: 'SEARCH_OPERATION_UNAVAILABLE' });
      const resultJson = JSON.stringify(result);
      if (new TextEncoder().encode(resultJson).byteLength > 1024 * 1024) throw Object.assign(new Error('Search result too large.'), { reasonCode: 'SEARCH_RESULT_TOO_LARGE' });
      if (!stopped && !controller.signal.aborted) await integration.completeProvider({ callId: call.callId, resultJson, errorCode: '' });
    } catch (error) {
      if (!stopped) await integration.completeProvider({ callId: call.callId, resultJson: '', errorCode: describeFailure(error).code }).catch(() => undefined);
    } finally { active.delete(call.callId); }
  }
  const settled = (async () => {
    const target = await integration.registerProvider({ integrationId: SEARCH_INTEGRATION_ID, displayName: 'Jev Search on this PC', operations: SEARCH_PROVIDER_OPERATIONS,
      skill: 'Query only the declared Jev engines and site combinations. The key stays on this PC. AI judgments use the consumer App’s own direct Runtime client. Never automatically replay a search.' });
    targetRef = target.targetRef;
    if (stopped) { await integration.unregisterProvider({ targetRef }); return; }
    while (!stopped) {
      const batch = await integration.pollProvider({ waitMs: 25_000 });
      if (stopped) break;
      for (const id of batch.canceledCallIds) active.get(id)?.abort();
      for (const call of batch.calls) void handle(call);
    }
  })().catch(error => { if (!stopped) { onFailure(describeFailure(error).code); stop(); } });
  function stop() {
    if (stopped) return;
    stopped = true;
    for (const controller of active.values()) controller.abort();
    active.clear();
    if (targetRef) void integration.unregisterProvider({ targetRef }).catch(() => undefined);
  }
  return { stop, settled };
}
