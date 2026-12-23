import { defineConfig } from 'astro/config';

export default defineConfig({
  // The domain is not chosen yet. Set SITE_URL once it is, so that the canonical and
  // hreflang links are written into the pages.
  site: process.env.SITE_URL,
  // Phaser is one large file, loaded only by the game page.
  vite: { build: { chunkSizeWarningLimit: 1700 } },
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'ja'],
    routing: { prefixDefaultLocale: false },
  },
});
