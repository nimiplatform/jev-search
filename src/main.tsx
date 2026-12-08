import {
  ensureNimiShellMounted,
  invokeBridge,
  listenShell,
  type NimiShellBootstrap,
} from '@nimiplatform/app-shell/runtime';
import { mountJevSearch } from './app';
import { createShellSearchTransport } from './lib/shell-transport';

function resolveDesktopShellBootstrap(): NimiShellBootstrap {
  const projected =
    typeof __NIMI_APP_SHELL_BOOTSTRAP__ !== 'undefined' ? __NIMI_APP_SHELL_BOOTSTRAP__ : undefined;
  if (!projected) {
    throw new Error('Missing build-time __NIMI_APP_SHELL_BOOTSTRAP__ projected from nimi.app.yaml.');
  }
  return { ...projected, carrier: projected.carrier ?? 'native' };
}

if (!document.getElementById('nimi-shell-bootstrap')) {
  const script = document.createElement('script');
  script.id = 'nimi-shell-bootstrap';
  script.type = 'application/json';
  script.textContent = JSON.stringify(resolveDesktopShellBootstrap());
  (document.head ?? document.documentElement).appendChild(script);
}
const shell = ensureNimiShellMounted(document);

const dispose = mountJevSearch(
  (resolve) =>
    createShellSearchTransport({
      invoke: invokeBridge,
      listen: listenShell,
      prepareSession: async (signal) => {
        await resolve(signal);
      },
    }),
  false,
  () => shell?.session?.dispose(),
);
if (import.meta.hot) import.meta.hot.dispose(dispose);
