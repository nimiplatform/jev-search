import { defineConfig, mergeConfig } from 'vite';
import { projectJevSearchShellBootstrap, sharedConfig } from './vite.config';
import { mobileAccess } from './capacitor.config';

export default defineConfig(
  mergeConfig(sharedConfig, {
    cacheDir: '.nimi/local/vite-mobile',
    plugins: [
      {
        name: 'jev-mobile-entry',
        transformIndexHtml: {
          order: 'pre',
          handler: (html: string) => html.replace('/src/main.tsx', '/src/main.mobile.tsx'),
        },
      },
    ],
    define: {
      __NIMI_APP_MOBILE_CONFIG__: JSON.stringify(mobileAccess),
      __NIMI_APP_SHELL_BOOTSTRAP__: JSON.stringify(projectJevSearchShellBootstrap('mobile')),
    },
    build: { outDir: 'dist-mobile' },
  }),
);
