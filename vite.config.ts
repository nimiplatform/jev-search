import { readFileSync } from 'node:fs';
import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import viteReact from '@vitejs/plugin-react';
import { defineConfig, type Plugin, type UserConfig } from 'vite';
import { parseAppManifestV2, projectShellBootstrapFromManifest } from '@nimiplatform/app-tools/vite';
import { themeScript } from './src/lib/theme-script';

/** Sets the colour scheme before the first paint, from the same script the tests run. */
function themeBeforePaint(): Plugin {
  let hostedScript: string | undefined;
  return {
    name: 'jev-search:theme-before-paint',
    configResolved(config) {
      // Hosted Web permits same-origin scripts and blocks inline execution.
      if (config.mode === 'web-release') hostedScript = `${config.build.assetsDir}/theme.js`;
    },
    buildStart() {
      if (hostedScript) this.emitFile({ type: 'asset', fileName: hostedScript, source: themeScript });
    },
    transformIndexHtml: () => [
      hostedScript
        ? { tag: 'script', attrs: { src: `/${hostedScript}` }, injectTo: 'head' }
        : { tag: 'script', children: themeScript, injectTo: 'head' },
    ],
  };
}

const manifestPath = path.resolve(import.meta.dirname, 'nimi.app.yaml');

export function projectJevSearchShellBootstrap(carrier: 'native' | 'mobile') {
  return projectShellBootstrapFromManifest(parseAppManifestV2(readFileSync(manifestPath, 'utf8')), {
    carrier,
  });
}

export const sharedConfig: UserConfig = {
  // The packaged Host loads dist/index.html from a file URL, so asset URLs stay relative.
  base: './',
  cacheDir: '.nimi/local/vite-desktop',
  // Generated references include tsconfig.json, which Vite treats as a full
  // reload. Candidate builds and Android output must not reset a live session.
  server: { watch: { ignored: ['**/.nimi/local/**', '**/dist-web/**', '**/dist-mobile/**', '**/android/**'] } },
  plugins: [
    // Generates src/routeTree.gen.ts from src/routes (see tsr.config.json).
    tanstackRouter({ target: 'react' }),
    viteReact(),
    tailwindcss(),
    themeBeforePaint(),
  ],
  resolve: { tsconfigPaths: true },
};

export default defineConfig({
  ...sharedConfig,
  define: {
    __NIMI_APP_SHELL_BOOTSTRAP__: JSON.stringify(projectJevSearchShellBootstrap('native')),
  },
});
