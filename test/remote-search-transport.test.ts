import { expect, it, vi } from 'vitest';
import type { NimiAppRuntimeClient, NimiIntegrationCall } from '@nimiplatform/sdk/app';
import { createRemoteSearchTransport, type SearchIntegrationClient } from '../src/lib/remote-search-transport';
import { SEARCH_INTEGRATION_ID, SEARCH_OPERATION_NAMES, SEARCH_OPERATIONS } from '../src/lib/search-integration';
import type { TaskEvent } from '../src/lib/search-protocol';
import type { DecisionSpec } from '../src/lib/decide';
import { fakeDecide } from './support/fakes';
function call(operation: string, status: NimiIntegrationCall['status'] = 'completed', result: unknown = {}): NimiIntegrationCall {
  return { callId: operation === SEARCH_OPERATIONS.query ? 'engine-query' : 'status-call', targetRef: 'pc', operation, status,
    resultJson: JSON.stringify(result), errorCode: '', consumerDisplayName: '', targetDisplayName: '', accountLabel: '', createdAt: null, updatedAt: null };
}
function setup() {
  const scope = new AbortController(); const judge = fakeDecide();
  const execute = vi.fn(async (spec: DecisionSpec, options: { signal?: AbortSignal; timeoutMs?: number }) => {
    const result = await judge.decide(spec, options);
    return { output: { type: 'text-decide', answers: result.answers }, traceId: result.traceId };
  });
  const ai = { scenario: { execute } } as unknown as NimiAppRuntimeClient['ai'];
  const api: SearchIntegrationClient = {
    listCatalog: vi.fn(async () => [{ targetRef: 'pc', integrationId: SEARCH_INTEGRATION_ID, kind: 'app', available: true,
      displayName: 'PC', accountLabel: '', operations: [], permittedOperations: SEARCH_OPERATION_NAMES, skill: '' }]),
    invoke: vi.fn(async ({ operation }) => operation === SEARCH_OPERATIONS.status
      ? call(operation, 'completed', { search1apiConfigured: true })
      : call(operation, 'completed', { results: [{ title: 'Bun', link: 'https://example.com/bun', snippet: 'A runtime' }] })),
    getCall: vi.fn(async () => call(SEARCH_OPERATIONS.query, 'accepted')),
    cancelCall: vi.fn(async () => call(SEARCH_OPERATIONS.query, 'unconfirmed')),
  };
  const resolve = vi.fn(async () => ({ integration: api, ai, signal: scope.signal }));
  return { api, scope, execute, resolve, transport: createRemoteSearchTransport(resolve, 1) };
}
it('runs the same pipeline with PC engine queries and direct Runtime judgments', async () => {
  const { api, transport, execute } = setup(); const events: TaskEvent[] = [];
  await transport.ask({ taskId: 'ui-task', q: 'Bun', s: ['google'] }, e => events.push(e), new AbortController().signal);
  expect(events.map(e => e.type)).toEqual(['intent', 'found', 'lane', 'done']);
  expect(events.every(e => e.taskId === 'ui-task')).toBe(true);
  expect(execute).toHaveBeenCalledTimes(2);
  expect(vi.mocked(api.invoke).mock.calls.filter(([input]) => input.operation === SEARCH_OPERATIONS.query)).toHaveLength(1);
  expect(api.cancelCall).not.toHaveBeenCalled();
  expect(transport.setKey).toBeUndefined();
  expect(execute).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'text-decide' }),
    expect.objectContaining({ selection: { slotId: 'main' } }),
  );
  expect(await transport.status()).toEqual({ search1apiConfigured: true });
});
it('retains an unconfirmed engine outcome as a failed lane, never fabricated results', async () => {
  const { api, transport } = setup(); const events: TaskEvent[] = [];
  const original = vi.mocked(api.invoke).getMockImplementation()!;
  vi.mocked(api.invoke).mockImplementation(input => input.operation === SEARCH_OPERATIONS.query ? Promise.resolve(call(input.operation, 'unconfirmed')) : original(input));
  await transport.ask({ taskId: 'ui', q: 'Bun', s: ['google'] }, e => events.push(e), new AbortController().signal);
  expect(events.find(e => e.type === 'lane')).toMatchObject({ items: [], errorCode: 'SEARCH_UNCONFIRMED' });
});
it('rejects unsafe engine result links at the App result boundary', async () => {
  const { api, transport } = setup(); const events: TaskEvent[] = [];
  vi.mocked(api.invoke).mockResolvedValueOnce(call(SEARCH_OPERATIONS.status, 'completed', { search1apiConfigured: true }))
    .mockResolvedValueOnce(call(SEARCH_OPERATIONS.query, 'completed', { results: [{ title: 'bad', link: 'javascript:alert(1)', snippet: '' }] }));
  await transport.ask({ taskId: 'ui', q: 'Bun', s: ['google'] }, e => events.push(e), new AbortController().signal);
  expect(events.find(e => e.type === 'lane')).toMatchObject({ items: [], errorCode: 'SEARCH_RESULT_INVALID' });
});
it('cancels a late accepted engine call once without replaying or adopting a new Runtime', async () => {
  const { api, transport, resolve } = setup(); const user = new AbortController();
  let accepted: ((value: NimiIntegrationCall) => void) | undefined;
  const original = vi.mocked(api.invoke).getMockImplementation()!;
  vi.mocked(api.invoke).mockImplementation(input => input.operation === SEARCH_OPERATIONS.query ? new Promise(r => { accepted = r; }) : original(input));
  const result = transport.ask({ taskId: 'ui', q: 'Bun', s: ['google'] }, () => {}, user.signal);
  const rejected = expect(result).rejects.toMatchObject({ name: 'AbortError' });
  await vi.waitFor(() => expect(accepted).toBeTypeOf('function'));
  user.abort(); await rejected; accepted!(call(SEARCH_OPERATIONS.query, 'accepted'));
  await vi.waitFor(() => expect(api.cancelCall).toHaveBeenCalledExactlyOnceWith({ callId: 'engine-query' }));
  expect(resolve).toHaveBeenCalledOnce();
});
it('permission rejection occurs before engine work or AI execution', async () => {
  const { api, transport, execute } = setup();
  const targets = await api.listCatalog();
  vi.mocked(api.listCatalog).mockResolvedValue(targets.map(t => ({ ...t, permittedOperations: [] })));
  await expect(transport.ask({ taskId: 'ui', q: 'Bun' }, () => {}, new AbortController().signal)).rejects.toMatchObject({ reasonCode: 'SEARCH_PERMISSION_REQUIRED' });
  expect(api.invoke).not.toHaveBeenCalled(); expect(execute).not.toHaveBeenCalled();
});

it('preserves a failed PC provider call and directs the user to its account settings', async () => {
  const { api, transport } = setup();
  const original = vi.mocked(api.invoke).getMockImplementation()!;
  vi.mocked(api.invoke).mockImplementation(async input => input.operation === SEARCH_OPERATIONS.query
    ? { ...call(input.operation, 'failed'), errorCode: 'PROVIDER_FAILED' }
    : original(input));
  const events: TaskEvent[] = [];
  await transport.ask({ taskId: 'ui', q: 'Bun', s: ['google'] }, event => events.push(event), new AbortController().signal);
  expect(events.find(event => event.type === 'lane')).toMatchObject({
    errorCode: 'PROVIDER_FAILED', error: expect.stringContaining('on your PC'), items: [],
  });
});
