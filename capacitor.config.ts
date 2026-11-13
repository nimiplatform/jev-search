import type { CapacitorConfig } from '@capacitor/cli';
import type { NimiRemoteAppConfig } from '@nimiplatform/kit/core/app-session';
import { resolveDevelopmentRealm } from '@nimiplatform/app-tools/development';

const realm = resolveDevelopmentRealm();
if (realm.name !== 'local') throw new Error('Jev Search Android currently has only a local test source. Select --realm local; official App Links are not admitted.');
export const mobileAccess: Omit<NimiRemoteAppConfig, 'fetch'> = {
  appId: 'io.github.nimiplatform.jev-search',
  clientId: 'io.github.nimiplatform.jev-search.android.dev',
  realmEnvironmentId: realm.environmentId,
  realmBaseUrl: realm.apiOrigin,
  officialWebBaseUrl: realm.webOrigin,
  redirectUri: 'ai.nimi.apps.jevsearch.dev:/oauth/callback',
};
const config: CapacitorConfig = {
  appId: 'ai.nimi.apps.jevsearch.dev', appName: 'Jev Search（测试）', webDir: 'dist-mobile', loggingBehavior: 'none',
  server: { androidScheme: 'https' },
  plugins: { NimiAppAccess: { realmBaseUrl: mobileAccess.realmBaseUrl, clientId: mobileAccess.clientId, redirectUri: mobileAccess.redirectUri } },
};
export default config;
