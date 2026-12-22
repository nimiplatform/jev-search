import type { NimiAppSession } from '@nimiplatform/app-shell';
import type { SearchScopeResolver } from './remote-search-transport';

/** Join technical preparation for this identity; never adopt a later login. */
export function createSearchScopeResolver(session: NimiAppSession, identityKey: string, identitySignal: AbortSignal): SearchScopeResolver {
  return async userSignal => {
    const signal = AbortSignal.any([identitySignal, ...(userSignal ? [userSignal] : []), AbortSignal.timeout(30_000)]);
    signal.throwIfAborted();
    return new Promise((resolve, reject) => {
      let unsubscribe = () => {};
      let settled = false;
      const finish = (error?: unknown) => {
        if (settled) return;
        settled = true; unsubscribe(); signal.removeEventListener('abort', abort);
        const state = session.getSnapshot();
        if (error) reject(error);
        else if (!state.pendingRevocation && state.runtime.status === 'connected' && !state.runtime.scope.signal.aborted) {
          resolve({ integration: state.runtime.scope.client.integration, ai: state.runtime.scope.client.ai, signal: state.runtime.scope.signal });
        } else {
          reject(Object.assign(new Error(state.issue?.message || 'Connect your PC in Nimi before searching.'), { reasonCode: state.issue?.reasonCode || 'SEARCH_RUNTIME_UNAVAILABLE' }));
        }
      };
      const abort = () => finish(signal.reason);
      const inspect = (connectReturned = false) => {
        const state = session.getSnapshot();
        if (state.pendingRevocation) {
          finish(Object.assign(new Error(state.issue?.message || 'Reconnect Jev Search in Nimi before searching.'), { reasonCode: state.issue?.reasonCode || 'RUNTIME_CLIENT_SOURCE_PAUSED' }));
        } else if (state.identity.status !== 'signed-in' || state.identity.viewKey !== identityKey) {
          finish(new DOMException('The signed-in account changed.', 'AbortError'));
        } else if (state.runtime.status === 'connected') finish();
        else if (state.runtime.status === 'unavailable' || (connectReturned && state.runtime.status === 'disconnected')) {
          finish(Object.assign(new Error(state.issue?.message || 'Connect your PC in Nimi before searching.'), { reasonCode: state.issue?.reasonCode || 'SEARCH_RUNTIME_UNAVAILABLE' }));
        }
      };
      unsubscribe = session.subscribe(() => inspect());
      signal.addEventListener('abort', abort, { once: true });
      // A pending connectRuntime can return before its connection completes.
      void session.connectRuntime().then(() => inspect(true), finish);
      inspect();
    });
  };
}
