import { createWebNimiAppSession, type NimiRemoteAppConfig } from '@nimiplatform/kit/auth/app/web';
import { mountJevSearch } from './app';
import { createRemoteSearchTransport } from './lib/remote-search-transport';
declare const __NIMI_APP_WEB_CONFIG__: NimiRemoteAppConfig;
const dispose = mountJevSearch(createWebNimiAppSession(__NIMI_APP_WEB_CONFIG__), createRemoteSearchTransport);
if (import.meta.hot) import.meta.hot.dispose(dispose);
