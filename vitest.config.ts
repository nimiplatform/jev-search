import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import { parseAppManifestV2, projectShellBootstrapFromManifest } from '@nimiplatform/app-tools/vite';

const jevSearchShellBootstrap = projectShellBootstrapFromManifest(
  parseAppManifestV2(readFileSync(new URL('./nimi.app.yaml', import.meta.url), 'utf8')),
  { carrier: 'native' },
);

export default defineConfig({
  define: {
    __NIMI_APP_SHELL_BOOTSTRAP__: JSON.stringify(jevSearchShellBootstrap),
  },
  test: {
    include: ['test/**/*.test.ts'],
  },
  resolve: {
    alias: { '@': new URL('./src', import.meta.url).pathname },
  },
});
