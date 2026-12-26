/* The list of pages given to search engines, each with its address in the other language. */
import type { APIRoute } from 'astro';
import { GAME_PATHS, LANG_PATHS, LANGS } from '../lib/sections';

export const GET: APIRoute = ({ site }) => {
  const address = (path: string) => new URL(path, site).href;
  const pages = [LANG_PATHS, GAME_PATHS].flatMap((paths) => {
    const languages = LANGS.map(
      (lang) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${address(paths[lang])}"/>`,
    ).join('');
    return LANGS.map((lang) => `<url><loc>${address(paths[lang])}</loc>${languages}</url>`);
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.join('\n')}
</urlset>
`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
