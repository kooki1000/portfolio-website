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

test('says whose page the information page is, in each language', async ({ page }) => {
  for (const [path, name, alternateName] of [
    ['/', 'Koki Ukai', '鵜飼 幸暉'],
    ['/ja/', '鵜飼 幸暉', 'Koki Ukai'],
  ]) {
    await page.goto(path);
    const about = await page.locator('script[type="application/ld+json"]').textContent();
    expect(JSON.parse(about!).mainEntity).toEqual({
      '@type': 'Person',
      name,
      alternateName,
      url: `${SITE}/`,
      sameAs: ['https://www.linkedin.com/in/koki-ukai', 'https://github.com/kooki1000'],
    });
  }
});
