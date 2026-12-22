import { createHashHistory, RouterProvider } from '@tanstack/react-router';
import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { SearchTransport } from './lib/host-transport';
import { NimiShellProvider, useNimiShell } from './lib/nimi-shell-context';
import type { SearchScopeResolver } from './lib/remote-search-transport';
import { createSearchScopeResolver } from './lib/session-search-scope';
import { SearchTransportContext } from './lib/transport-context';
import { getRouter } from './router';
import './styles.css';

type TransportFactory = (scope: SearchScopeResolver) => SearchTransport;
type ShellProps = { createTransport: TransportFactory };

function SearchWorkspace({ createTransport }: ShellProps) {
  const { session, snapshot, lifecycle } = useNimiShell();
  const [router, setRouter] = useState<ReturnType<typeof getRouter> | null>(null);

  useEffect(() => {
    const history = createHashHistory();
    // Search history belongs to this admitted view and is never replayed on a new login.
    history.replace('/');
    setRouter(getRouter({ history }));
    return () => {
      history.replace('/');
      history.destroy();
    };
  }, []);

  const identityKey = snapshot.identity.status === 'signed-in' ? snapshot.identity.viewKey : null;
  const identitySignal = snapshot.identity.status === 'signed-in' ? snapshot.identity.signal : null;
  const transport = useMemo(() => {
    if (!session || !identityKey || !identitySignal || lifecycle.revoked || snapshot.pendingRevocation) {
      return null;
    }
    return createTransport(createSearchScopeResolver(session, identityKey, identitySignal));
  }, [session, identityKey, identitySignal, lifecycle.revoked, snapshot.pendingRevocation, createTransport]);

  if (!router) return null;
  return (
    <SearchTransportContext.Provider value={transport}>
      <RouterProvider router={router} />
    </SearchTransportContext.Provider>
  );
}

function SearchAccess(props: ShellProps) {
  const { snapshot, lifecycle } = useNimiShell();
  if (lifecycle.revoked || snapshot.pendingRevocation) return null;
  return <SearchWorkspace key={lifecycle.workspaceEpoch} {...props} />;
}

export function mountJevSearch(
  createTransport: TransportFactory,
  _web = false,
  onDispose?: () => void,
): () => void {
  const container = document.getElementById('app');
  if (!container) throw new Error('index.html has no #app element');
  const root = createRoot(container);
  root.render(
    <StrictMode>
      <NimiShellProvider>
        <SearchAccess createTransport={createTransport} />
      </NimiShellProvider>
    </StrictMode>,
  );
  return () => {
    root.unmount();
    onDispose?.();
  };
}
