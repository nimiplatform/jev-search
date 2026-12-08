import { defineConfig, loadEnv, mergeConfig } from 'vite';
import { nimiAppVitePlugin } from '@nimiplatform/app-tools/vite';
import { sharedConfig } from './vite.config';

export default defineConfig(({ mode }) =>
  mergeConfig(sharedConfig, {
    cacheDir: 'node_modules/.vite/jev-search-web',
    plugins: [
      nimiAppVitePlugin({
        root: import.meta.dirname,
        env: { ...loadEnv(mode, import.meta.dirname, ''), ...process.env },
        credentialMode: 'same-origin-cookie',
        release: mode === 'web-release',
      }),
      {
        name: 'jev-web-entry',
        transformIndexHtml: {
          order: 'pre',
          handler: (html: string) => html.replace('/src/main.tsx', '/src/main.web.tsx'),
        },
      },
    ],
    build: { outDir: 'dist-web' },
  }),
);
