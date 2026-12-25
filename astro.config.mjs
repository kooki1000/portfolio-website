import { rename, rmdir } from 'node:fs/promises';
import { defineConfig } from 'astro/config';

export default defineConfig({
  // The domain is not chosen yet. Set SITE_URL once it is, so that the canonical and
  // hreflang links, and the address of the sharing picture, are written into the pages.
  site: process.env.SITE_URL,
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
    {
      name: 'site-url-reminder',
      hooks: {
        'astro:build:done': ({ logger }) => {
          if (process.env.SITE_URL) return;
          logger.warn(
            'SITE_URL is not set. This build has no canonical or hreflang links, and a shared link shows no picture. Set it to the site’s address, such as https://example.com, before going live.',
          );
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
