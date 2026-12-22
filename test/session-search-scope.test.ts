import { expect, it, vi } from 'vitest';
import type { NimiAppSession, NimiAppSessionSnapshot } from '@nimiplatform/app-shell';
import type { NimiAppRuntimeClient } from '@nimiplatform/sdk/app';
import { createSearchScopeResolver } from '../src/lib/session-search-scope';

const features = { modelSettings: true, localAgents: false, agentManagement: false };

function session() {
  const identity = new AbortController(); const runtime = new AbortController();
  const client = { integration: {} } as NimiAppRuntimeClient;
  let snapshot: NimiAppSessionSnapshot = { identity: { status: 'signed-in', user: null, viewKey: 'account-1', signal: identity.signal },
    runtime: { status: 'connecting' }, busy: 'none', issue: null, pendingRevocation: false, revoked: false, view: null, webView: null };
  const listeners = new Set<() => void>();
  const port = { getSnapshot: () => snapshot, subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    connectRuntime: vi.fn(async () => {}) } as unknown as NimiAppSession;
  const publish = (next: Partial<NimiAppSessionSnapshot>) => { snapshot = { ...snapshot, ...next }; for (const listener of listeners) listener(); };
  return { identity, runtime, port, publish, listeners, client, resolve: createSearchScopeResolver(port, 'account-1', identity.signal) };
}
it('joins an already pending technical connection even when connectRuntime returns early', async () => {
  const s = session(); const ready = vi.fn();
  const result = s.resolve().then(scope => { ready(); return scope; });
  await Promise.resolve(); await Promise.resolve();
  expect(ready).not.toHaveBeenCalled();
  const scope = { features, client: s.client, signal: s.runtime.signal, viewKey: 'runtime-1' };
  s.publish({ runtime: { status: 'connected', scope }, view: { viewKey: 'web-1', scope } });
  expect(await result).toEqual({ integration: s.client.integration, ai: s.client.ai, signal: s.runtime.signal });
  expect(s.listeners.size).toBe(0);
});
it('refuses a replacement account instead of adopting its connected Runtime', async () => {
  const s = session(); const result = s.resolve();
  const rejected = expect(result).rejects.toMatchObject({ name: 'AbortError' });
  s.publish({ identity: { status: 'signed-in', user: null, viewKey: 'account-2', signal: new AbortController().signal },
    runtime: { status: 'connected', scope: { features, client: s.client, signal: s.runtime.signal, viewKey: 'runtime-2' } } });
  await rejected;
  expect(s.listeners.size).toBe(0);
});
it('removes the pending observer when the user stops before the PC connects', async () => {
  const s = session(); const user = new AbortController();
  const result = s.resolve(user.signal); const rejected = expect(result).rejects.toMatchObject({ name: 'AbortError' });
  user.abort(); await rejected;
  expect(s.listeners.size).toBe(0);
  expect(s.port.connectRuntime).toHaveBeenCalledOnce();
});
it('rejects immediately when the session is pending revocation', async () => {
  const s = session();
  s.publish({ revoked: true, pendingRevocation: true, issue: { area: 'runtime', message: 'Source paused', reasonCode: 'RUNTIME_CLIENT_SOURCE_PAUSED' } });
  await expect(s.resolve()).rejects.toMatchObject({ reasonCode: 'RUNTIME_CLIENT_SOURCE_PAUSED' });
  expect(s.listeners.size).toBe(0);
});
it('does not start a new connection on late revocation without diagnostics', async () => {
  const s = session();
  s.publish({ revoked: true });
  await expect(s.resolve()).rejects.toMatchObject({ reasonCode: 'SEARCH_RUNTIME_UNAVAILABLE' });
  expect(s.port.connectRuntime).not.toHaveBeenCalled();
  expect(s.listeners.size).toBe(0);
});
