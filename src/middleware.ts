/* Runs on every page as it is built. */
import { defineMiddleware } from 'astro:middleware';
import { showMarks } from './lib/marks';

export const onRequest = defineMiddleware(async (_, next) => {
  const page = await next();
  if (!page.headers.get('content-type')?.includes('text/html')) return page;
  return new Response(showMarks(await page.text()), page);
});
