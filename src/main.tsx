import {
  ensureNimiShellMounted,
  invokeBridge,
  listenShell,
  type NimiShellBootstrap,
} from '@nimiplatform/app-shell/runtime';
import { mountJevSearch } from './app';
import { createShellSearchTransport } from './lib/shell-transport';

const DESKTOP_BOOTSTRAP: NimiShellBootstrap = {
  appId: 'io.github.nimiplatform.jev-search',
  displayName: 'Jev Search',
  surfaceTone: 'auto',
  accessMode: 'auth-required',
  carrier: 'native',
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
  script.textContent = JSON.stringify(DESKTOP_BOOTSTRAP);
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
