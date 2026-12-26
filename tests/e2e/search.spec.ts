/* What a search engine is told about the site. */
import { expect, test } from '@playwright/test';

const SITE = 'https://kokiukai.com';

test('lists each page under the address it gives itself', async ({ page, request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, address]) => address);
  expect(listed).toEqual(['/', '/ja/', '/game/', '/ja/game/'].map((path) => SITE + path));
  for (const address of listed) {
    await page.goto(address.slice(SITE.length));
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', address);
  }
});
