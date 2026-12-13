import type { NimiAppRuntimeClient, NimiIntegrationCall, NimiIntegrationConsumerClient } from '@nimiplatform/sdk/app';
import { NOT_CONFIGURED } from './search-protocol';
import type { SearchTransport } from './host-transport';
import { SEARCH_INTEGRATION_ID, SEARCH_OPERATION_NAMES, SEARCH_OPERATIONS } from './search-integration';
import { readRemoteSearchStatus, readRemoteSearchResults } from './remote-search-results';
import { askStream, OVERALL_BUDGET_MS } from './pipeline';
import { memoryCache } from './cache';
import { createNimiDecide } from './nimi-decide';
import { validateAskRequest } from './validate';

export type SearchIntegrationClient = Pick<NimiIntegrationConsumerClient, 'listCatalog' | 'invoke' | 'getCall' | 'cancelCall'>;
export type SearchRuntimeScope = { integration: SearchIntegrationClient; ai: NimiAppRuntimeClient['ai']; signal: AbortSignal };
export type SearchScopeResolver = (signal?: AbortSignal) => Promise<SearchRuntimeScope>;
const failure = (code: string, message: string) => Object.assign(new Error(message), { reasonCode: code });
function within<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    if (signal.aborted) { void promise.catch(() => undefined); reject(signal.reason); return; }
    signal.addEventListener('abort', abort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}
function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const abort = () => { clearTimeout(timer); reject(signal.reason); };
    const timer = setTimeout(() => { signal.removeEventListener('abort', abort); resolve(); }, ms);
    if (signal.aborted) abort(); else signal.addEventListener('abort', abort, { once: true });
  });
}
function assertCompleted(call: NimiIntegrationCall) {
  if (call.status === 'failed' && call.errorCode === 'PROVIDER_FAILED') {
    throw failure(call.errorCode, 'The PC search service could not complete this request. Check the source and your Search1API account in Jev Search on your PC.');
  }
  if (call.status !== 'completed') throw failure(call.errorCode || `SEARCH_${call.status.toUpperCase()}`,
    call.status === 'unconfirmed' ? 'The PC could not confirm this engine query. Received results are kept; no search is replayed.'
      : `The PC engine query ${call.status}. Received results are kept.`);
}
/** One identity view. PC engine queries and direct Runtime AI retain their own owners. */
export function createRemoteSearchTransport(resolveScope: SearchScopeResolver, pollMs = 250): SearchTransport {
  const cache = memoryCache();
  async function target(api: SearchIntegrationClient, signal: AbortSignal) {
    const targets = (await within(api.listCatalog(), signal)).filter(row => row.integrationId === SEARCH_INTEGRATION_ID && row.available);
    if (!targets.length) throw failure('SEARCH_PC_APP_UNAVAILABLE', 'Open Jev Search on your PC and keep it open while searching here.');
    const allowed = targets.filter(row => SEARCH_OPERATION_NAMES.every(name => row.permittedOperations.includes(name)));
    if (!allowed.length) throw failure('SEARCH_PERMISSION_REQUIRED', 'In Nimi Home → Integrations, allow this Jev Search client to use the PC search operations.');
    if (allowed.length !== 1) throw failure('SEARCH_TARGET_AMBIGUOUS', 'More than one PC Jev Search is available. In Nimi Home → Integrations, keep access to the one you want to use.');
    return allowed[0]!.targetRef;
  }
  async function readCall(api: SearchIntegrationClient, targetRef: string, operation: string, input: unknown, signal: AbortSignal) {
    let callId: string | null = null, finished = false, cancelSent = false;
    const cancel = () => {
      if (!callId || finished || cancelSent) return;
      cancelSent = true;
      void api.cancelCall({ callId }).catch(() => undefined);
    };
    signal.throwIfAborted();
    signal.addEventListener('abort', cancel, { once: true });
    try {
      const pending = api.invoke({ targetRef, operation, inputJson: JSON.stringify(input) }).then(call => {
        callId = call.callId;
        if (signal.aborted) cancel();
        return call;
      });
      let call = await within(pending, signal);
      while (call.status === 'accepted') {
        await pause(pollMs, signal);
        call = await within(api.getCall({ callId: call.callId }), signal);
      }
      finished = true;
      assertCompleted(call);
      return call.resultJson;
    } catch (error) { cancel(); throw error; }
    finally { signal.removeEventListener('abort', cancel); }
  }
  return {
    async status() {
      const scope = await resolveScope();
      const signal = AbortSignal.any([scope.signal, AbortSignal.timeout(15_000)]);
      return readRemoteSearchStatus(await readCall(scope.integration, await target(scope.integration, signal), SEARCH_OPERATIONS.status, {}, signal));
    },
    async ask(params, onEvent, userSignal) {
      const scope = await resolveScope(userSignal);
      const signal = AbortSignal.any([userSignal, scope.signal]);
      const targetRef = await target(scope.integration, signal);
      const configured = readRemoteSearchStatus(await readCall(scope.integration, targetRef, SEARCH_OPERATIONS.status, {}, signal));
      if (!configured.search1apiConfigured) throw failure(NOT_CONFIGURED, 'Configure the Search1API key in Jev Search on your PC.');
      const request = validateAskRequest(params);
      const stream = askStream({
        decide: createNimiDecide((spec, options) => scope.ai.scenario.execute(spec, options)), cache,
        search: async (query, querySignal) => readRemoteSearchResults(await readCall(scope.integration, targetRef, SEARCH_OPERATIONS.query, query, querySignal)),
      }, { request: request.q, window: request.w, sources: request.s }, { signal, budgetMs: OVERALL_BUDGET_MS });
      for await (const event of stream) {
        signal.throwIfAborted();
        onEvent({ ...event, taskId: params.taskId });
      }
      signal.throwIfAborted();
    },
  };
}
