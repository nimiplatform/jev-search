import { createMobileNimiAppSession } from '@nimiplatform/kit/auth/app/mobile';
import type { NimiRemoteAppConfig } from '@nimiplatform/kit/core/app-session';
import { mountJevSearch } from './app';
import { createRemoteSearchTransport } from './lib/remote-search-transport';
declare const __NIMI_APP_MOBILE_CONFIG__: Omit<NimiRemoteAppConfig, 'fetch'>;
const dispose = mountJevSearch(createMobileNimiAppSession(__NIMI_APP_MOBILE_CONFIG__), createRemoteSearchTransport);
if (import.meta.hot) import.meta.hot.dispose(dispose);
