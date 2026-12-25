/* What a page says of itself to whoever a link to it is sent to. */
import { expect, test } from '@playwright/test';

const PAGES = [
  ['/', 'info-en', 'en_US'],
  ['/ja/', 'info-ja', 'ja_JP'],
  ['/game/', 'game-en', 'en_US'],
  ['/ja/game/', 'game-ja', 'ja_JP'],
] as const;

for (const [path, picture, locale] of PAGES) {
  test(`says what to show for a shared link to ${path}`, async ({ page, request }) => {
    await page.goto(path);
    const content = (name: string) =>
      page.locator(`meta[property="${name}"], meta[name="${name}"]`).getAttribute('content');
    expect(await content('og:title')).toBe(await page.title());
    expect(await content('og:description')).toBe(await content('description'));
    expect(await content('og:locale')).toBe(locale);
    expect(await content('twitter:card')).toBe('summary_large_image');
    const response = await request.get(`/share/${picture}.png`);
    expect(response.headers()['content-type']).toBe('image/png');
    // A PNG says its width and height near its start.
    const head = await response.body();
    expect([head.readUInt32BE(16), head.readUInt32BE(20)]).toEqual([1200, 630]);
  });
}
