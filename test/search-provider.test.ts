import { afterEach, expect, it, vi } from 'vitest';
import type { NimiIntegrationProviderCall, NimiIntegrationProviderPoll } from '@nimiplatform/sdk/app';
import type { SearchKeyStore } from '../host/search-host';
import { startSearchProvider } from '../src-electron/search-provider';
import { SEARCH_OPERATIONS } from '../src/lib/search-integration';
import { memoryKeyStore, stubSearch1Api, untilAborted } from './support/fakes';

const stops: Array<() => void> = [];
afterEach(() => { stops.splice(0).forEach(stop => stop()); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

function harness(host: SearchKeyStore) {
  let deliver: ((batch: NimiIntegrationProviderPoll) => void) | undefined;
  const completed = new Map<string, { resultJson: string; errorCode: string }>();
  const integration = {
    registerProvider: vi.fn(async () => ({ targetRef: 'pc-search' }) as never),
    unregisterProvider: vi.fn(async () => ({ removed: true })),
    pollProvider: vi.fn(() => new Promise<NimiIntegrationProviderPoll>(resolve => { deliver = resolve; })),
    completeProvider: vi.fn(async (result: { callId: string; resultJson: string; errorCode: string }) => {
      completed.set(result.callId, result); return { accepted: true };
    }),
  };
  const provider = startSearchProvider(integration, host);
  stops.push(provider.stop);
  async function send(calls: NimiIntegrationProviderCall[] = [], canceledCallIds: string[] = []) {
    await vi.waitFor(() => expect(deliver).toBeTypeOf('function'));
    const receive = deliver!; deliver = undefined; receive({ calls, canceledCallIds });
  }
  async function result(id: string) {
    await vi.waitFor(() => expect(completed.has(id)).toBe(true));
    return completed.get(id)!;
  }
  return { ...provider, integration, completed, send, result };
}
function call(callId: string, operation: string, input: unknown, consumerRef = 'actual-owner'): NimiIntegrationProviderCall {
  return { callId, targetRef: 'pc-search', operation, inputJson: JSON.stringify(input), consumerRef, consumerDisplayName: 'Same display name', inputAssets: [] };
}

it('runs one allowed engine query with the private key and returns only search results', async () => {
  const requests = stubSearch1Api(() => [{ title: 'Bun', link: 'https://example.com/bun', snippet: 'A runtime' }]);
  const p = harness(memoryKeyStore('test-key'));
  await p.send([call('query-1', SEARCH_OPERATIONS.query, { query: 'Bun', service: 'google', maxResults: 8 })]);
  expect(JSON.parse((await p.result('query-1')).resultJson).results).toEqual([{ title: 'Bun', link: 'https://example.com/bun', snippet: 'A runtime' }]);
  expect(requests).toHaveLength(1);
  expect(JSON.stringify(await p.result('query-1'))).not.toContain('test-key');
});
it('refuses a service/site combination outside the App search engines', async () => {
  const requests = stubSearch1Api(() => []); const p = harness(memoryKeyStore('test-key'));
  await p.send([call('foreign-site', SEARCH_OPERATIONS.query, { query: 'Bun', service: 'google', includeSites: ['unrelated.example'] })]);
  expect((await p.result('foreign-site')).errorCode).toBe('SEARCH_LANE_INVALID');
  expect(requests).toHaveLength(0);
});
it('stops the exact HTTP reader when Runtime reports its call canceled', async () => {
  const requests = stubSearch1Api((_call, init) => untilAborted<Response>(init?.signal ?? undefined));
  const p = harness(memoryKeyStore('test-key'));
  await p.send([call('query-stop', SEARCH_OPERATIONS.query, { query: 'Bun', service: 'google' })]);
  await vi.waitFor(() => expect(requests).toHaveLength(1));
  await p.send([], ['query-stop']);
  expect((await p.result('query-stop')).errorCode).toBe('AbortError');
});
it('scope retirement aborts HTTP and prevents completion into a later scope', async () => {
  const requests = stubSearch1Api((_call, init) => untilAborted<Response>(init?.signal ?? undefined));
  const p = harness(memoryKeyStore('test-key'));
  await p.send([call('old-scope', SEARCH_OPERATIONS.query, { query: 'Bun', service: 'google' })]);
  await vi.waitFor(() => expect(requests).toHaveLength(1));
  p.stop();
  await p.send(); await p.settled;
  expect(p.integration.unregisterProvider).toHaveBeenCalledOnce();
  expect(p.completed.size).toBe(0);
});
it('returns key presence, rejects unknown operations and never offers remote key writing', async () => {
  const keyStore = memoryKeyStore('test-key'); const p = harness(keyStore);
  await p.send([call('status', SEARCH_OPERATIONS.status, {}), call('write', 'search.setKey', {})]);
  expect(JSON.parse((await p.result('status')).resultJson)).toEqual({ search1apiConfigured: true });
  expect((await p.result('write')).errorCode).toBe('SEARCH_OPERATION_UNAVAILABLE');
  expect(keyStore.set).not.toHaveBeenCalled();
});
