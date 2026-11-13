import { createHashHistory, RouterProvider, type RouterHistory } from '@tanstack/react-router';
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { NimiAppSessionProvider, NimiAppAccessGate, useNimiAppSession } from '@nimiplatform/kit/auth/app';
import { NimiThemeProvider, TooltipProvider } from '@nimiplatform/kit/ui';
import type { NimiAppSession } from '@nimiplatform/kit/core/app-session';
import type { SearchTransport } from './lib/host-transport';
import type { SearchScopeResolver } from './lib/remote-search-transport';
import { createSearchScopeResolver } from './lib/session-search-scope';
import { SearchTransportContext } from './lib/transport-context';
import { getRouter } from './router';
import { AISettings } from './components/ai-settings';
import { AccountMenu } from './components/account-menu';
import './styles.css';

type TransportFactory = (scope: SearchScopeResolver) => SearchTransport;
function SearchWorkspace({ history, createTransport }: { history: RouterHistory; createTransport: TransportFactory }) {
  const { session, snapshot } = useNimiAppSession();
  const [workspace] = useState(() => {
    if (snapshot.identity.status !== 'signed-in') throw new Error('Search workspace requires a signed-in account.');
    // Old URL parameters are not a new search instruction for another login.
    // Technical disconnect keeps this same workspace and received results.
    history.replace('/');
    const resolve = createSearchScopeResolver(session, snapshot.identity.viewKey, snapshot.identity.signal);
    return { router: getRouter({ history }), transport: createTransport(resolve) };
  });
  return <SearchTransportContext.Provider value={workspace.transport}>
    <RouterProvider router={workspace.router} />
  </SearchTransportContext.Provider>;
}
function ConnectionNotice() {
  const { session, snapshot } = useNimiAppSession();
  if (snapshot.identity.status !== 'signed-in' || session.account.kind !== 'app-session') return null;
  if (snapshot.runtime.status === 'connected') return <p className="px-4 py-2 text-center text-xs text-muted-foreground">Keep Jev Search open on your PC for engine queries. AI judgments run on your connected Runtime.</p>;
  const connecting = snapshot.runtime.status === 'connecting';
  return <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b px-4 py-2 text-sm" role="status">
    <span>{connecting ? snapshot.runtime.status === 'connecting' && snapshot.runtime.stage === 'waiting-for-pc'
      ? 'Waiting for your PC. On first use, allow Jev Search in Nimi Home → Settings → Account security.'
      : 'Connecting to your PC…' : 'Your PC is disconnected. Received results stay here.'}</span>
    <button className="min-h-11 text-link underline" type="button" onClick={() => {
      if (connecting) session.disconnectRuntime(); else void session.connectRuntime();
    }}>{connecting ? 'Cancel connection' : 'Connect PC'}</button>
    {snapshot.issue && <p className="w-full break-words text-center text-muted-foreground">{snapshot.issue.message}</p>}
  </div>;
}

function SearchAccess({ history, createTransport }: { history: RouterHistory; createTransport: TransportFactory }) {
  const { session, snapshot } = useNimiAppSession();
  const gate = <NimiAppAccessGate requireRuntime={false} externalAccountControl language="en">
    <SearchWorkspace history={history} createTransport={createTransport} />
  </NimiAppAccessGate>;
  if (snapshot.identity.status === 'signed-in') return gate;
  return <div className="jev-access flex flex-1 flex-col justify-center py-8">
    <section className="mx-auto w-full max-w-xl px-12" aria-label="Before you start">
      <h1 className="display text-3xl leading-tight">Find the right links.</h1>
      <p className="mt-3 text-muted-foreground">Choose sources and see how closely each result matches your search.</p>
      <p className="mt-3 text-sm leading-relaxed">{session.account.kind === 'app-session'
        ? 'Open Nimi Home and Jev Search on your PC, with its Search1API key configured. Searches run there; your key stays on the PC.'
        : 'Use your Nimi Home account to continue. Configure a Search1API key in Search settings before your first search.'}</p>
    </section>
    {gate}
  </div>;
}

/** Official session shell around the App's existing search UX and pipeline. */
export function mountJevSearch(session: NimiAppSession, createTransport: TransportFactory): () => void {
  const container = document.getElementById('app');
  if (!container) throw new Error('index.html has no #app element');
  const history = createHashHistory();
  const root = createRoot(container);
  root.render(<StrictMode><NimiThemeProvider accentPack="nimi-accent"><TooltipProvider><NimiAppSessionProvider session={session}>
    <header className="jev-account-header flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2">
      <strong className="text-sm">Jev Search</strong>
      <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2"><AISettings /><AccountMenu /></div>
    </header>
    <ConnectionNotice />
    <SearchAccess history={history} createTransport={createTransport} />
  </NimiAppSessionProvider></TooltipProvider></NimiThemeProvider></StrictMode>);
  void session.start();
  return () => { root.unmount(); history.destroy(); session.dispose(); };
}
