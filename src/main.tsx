import { createDesktopNimiAppSession } from '@nimiplatform/kit/auth/app/desktop';
import { invoke, listenShell } from '@nimiplatform/kit/shell/renderer/bridge';
import { mountJevSearch } from './app';
import { createShellSearchTransport } from './lib/shell-transport';

const dispose = mountJevSearch(createDesktopNimiAppSession(), resolve => createShellSearchTransport({
  invoke, listen: listenShell, prepareSession: async signal => { await resolve(signal); },
}));
if (import.meta.hot) import.meta.hot.dispose(dispose);
