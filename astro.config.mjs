import { rename, rmdir } from 'node:fs/promises';
import { defineConfig } from 'astro/config';

export default defineConfig({
  // The canonical and hreflang links, and the address of the sharing picture, are written with this.
  site: 'https://kokiukai.com',
  integrations: [
    {
      // A host shows the nearest 404.html above a wrong address. Astro writes only the top one that
      // way, so the Japanese one is moved to where it is looked for.
      name: 'japanese-not-found',
      hooks: {
        'astro:build:done': async ({ dir }) => {
          await rename(new URL('ja/404/index.html', dir), new URL('ja/404.html', dir));
          await rmdir(new URL('ja/404/', dir));
        },
      },
    },
  ],
  // Phaser is one large file, loaded only by the game page.
  vite: { build: { chunkSizeWarningLimit: 1700 } },
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'ja'],
    routing: { prefixDefaultLocale: false },
  },
});
