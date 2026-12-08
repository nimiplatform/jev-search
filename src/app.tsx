import { createHashHistory, RouterProvider } from '@tanstack/react-router';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { SearchTransport } from './lib/host-transport';
import { NimiShellProvider, useNimiShell } from './lib/nimi-shell-context';
import type { SearchScopeResolver } from './lib/remote-search-transport';
import { createSearchScopeResolver } from './lib/session-search-scope';
import { SearchTransportContext } from './lib/transport-context';
import { getRouter } from './router';
import { SettingsButton } from './components/settings';
import { ThemeToggle } from './components/theme-toggle';
import './styles.css';

type TransportFactory = (scope: SearchScopeResolver) => SearchTransport;
type ShellProps = { createTransport: TransportFactory; web: boolean };

function SearchWorkspace({ createTransport, web }: ShellProps) {
  const { session, snapshot } = useNimiShell();
  const [workspace, setWorkspace] = useState<{ router: ReturnType<typeof getRouter>; transport: SearchTransport } | null>(null);
  const identity = snapshot.identity;
  useEffect(() => {
    if (!session || identity.status !== 'signed-in') return;
    const history = createHashHistory();
    // Search history belongs to this admitted view and is never replayed on a new login.
    history.replace('/');
    const resolve = createSearchScopeResolver(session, identity.viewKey, identity.signal);
    setWorkspace({ router: getRouter({ history }), transport: createTransport(resolve) });
    return () => history.destroy();
  }, [session, identity.status === 'signed-in' ? identity.signal : null, createTransport]);
  if (!workspace) return null;
  const connected = snapshot.runtime.status === 'connected';
  return (
    <SearchTransportContext.Provider value={workspace.transport}>
      <header className="jev-account-header flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2">
        <strong className="text-sm">Jev Search</strong>
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          <SettingsButton disabled={!connected} />
          <ThemeToggle />
          <nimi-model-pill slot-id="main" />
          <nimi-status-pill variant="pill" align="end" />
        </div>
      </header>
      {web && !connected && (
        <p role="status" className="border-b px-4 py-2 text-sm">
          {snapshot.runtime.status === 'disconnected'
            ? 'Your draft is here. Open the connection menu to reconnect your PC.'
            : 'Your PC is reconnecting. You can keep editing your question.'}
        </p>
      )}
      <RouterProvider router={workspace.router} />
    </SearchTransportContext.Provider>
  );
}

function SearchAccess(props: ShellProps) {
  const { snapshot } = useNimiShell();
  if (snapshot.identity.status !== 'signed-in') return null;
  if (props.web) {
    if (!snapshot.webView) return null;
    return <SearchWorkspace key={snapshot.webView.viewKey} {...props} />;
  }
  if (snapshot.runtime.status !== 'connected') return null;
  return <SearchWorkspace key={snapshot.runtime.scope.viewKey} {...props} />;
}

export function mountJevSearch(
  createTransport: TransportFactory,
  web = false,
  onDispose?: () => void,
): () => void {
  const container = document.getElementById('app');
  if (!container) throw new Error('index.html has no #app element');
  const root = createRoot(container);
  root.render(
    <StrictMode>
      <NimiShellProvider>
        <SearchAccess createTransport={createTransport} web={web} />
      </NimiShellProvider>
    </StrictMode>,
  );
  return () => {
    root.unmount();
    onDispose?.();
  };
}
