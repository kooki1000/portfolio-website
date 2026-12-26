/* Lets search engines read everything, and says where the list of pages is. */
import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *
Allow: /

Sitemap: ${new URL('/sitemap.xml', site).href}
`);
