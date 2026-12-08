import {
  createMobileNimiAppSession,
  ensureNimiShellMounted,
  type NimiRemoteAppConfig,
  type NimiShellBootstrap,
} from '@nimiplatform/app-shell/mobile';
import { mountJevSearch } from './app';
import { createRemoteSearchTransport } from './lib/remote-search-transport';

declare const __NIMI_APP_MOBILE_CONFIG__: Omit<NimiRemoteAppConfig, 'fetch'>;

const MOBILE_BOOTSTRAP: NimiShellBootstrap = {
  appId: 'io.github.nimiplatform.jev-search',
  displayName: 'Jev Search',
  surfaceTone: 'auto',
  accessMode: 'auth-required',
  carrier: 'mobile',
  aiSlots: [
    {
      slotId: 'main',
      capabilityContract: 'text.decide',
      label: 'Decision Model',
      description: 'Choose search sources, time ranges, per-engine search terms, and rank returned links.',
      required: true,
    },
  ],
};

if (!document.getElementById('nimi-shell-bootstrap')) {
  const script = document.createElement('script');
  script.id = 'nimi-shell-bootstrap';
  script.type = 'application/json';
  script.textContent = JSON.stringify(MOBILE_BOOTSTRAP);
  (document.head ?? document.documentElement).appendChild(script);
}
const shell = ensureNimiShellMounted(document);
const session = createMobileNimiAppSession(__NIMI_APP_MOBILE_CONFIG__);
shell?.attachSession(session, { autoStart: true });

const dispose = mountJevSearch(createRemoteSearchTransport, false, () => session.dispose());
if (import.meta.hot) import.meta.hot.dispose(dispose);
