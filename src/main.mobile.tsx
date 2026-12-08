import {
  createMobileNimiAppSession,
  ensureNimiShellMounted,
  type NimiRemoteAppConfig,
  type NimiShellBootstrap,
} from '@nimiplatform/app-shell/mobile';
import { mountJevSearch } from './app';
import { createRemoteSearchTransport } from './lib/remote-search-transport';

declare const __NIMI_APP_MOBILE_CONFIG__: Omit<NimiRemoteAppConfig, 'fetch'>;

function resolveMobileShellBootstrap(): NimiShellBootstrap {
  const projected =
    typeof __NIMI_APP_SHELL_BOOTSTRAP__ !== 'undefined' ? __NIMI_APP_SHELL_BOOTSTRAP__ : undefined;
  if (!projected) {
    throw new Error('Missing build-time __NIMI_APP_SHELL_BOOTSTRAP__ projected from nimi.app.yaml.');
  }
  return { ...projected, carrier: projected.carrier ?? 'mobile' };
}

if (!document.getElementById('nimi-shell-bootstrap')) {
  const script = document.createElement('script');
  script.id = 'nimi-shell-bootstrap';
  script.type = 'application/json';
  script.textContent = JSON.stringify(resolveMobileShellBootstrap());
  (document.head ?? document.documentElement).appendChild(script);
}
const shell = ensureNimiShellMounted(document);
const session = createMobileNimiAppSession(__NIMI_APP_MOBILE_CONFIG__);
shell?.attachSession(session, { autoStart: true });

const dispose = mountJevSearch(createRemoteSearchTransport, false, () => session.dispose());
if (import.meta.hot) import.meta.hot.dispose(dispose);
