/* What is shown at an address that has no page. A host shows the nearest 404.html above the address,
   so /ja/ has its own. The preview server only knows the top one, so the Japanese one is opened by
   its own name. */
import { expect, test } from '@playwright/test';

test('says so at a wrong address, with the ways back', async ({ page }) => {
  const response = await page.goto('/no-such-page');
  expect(response!.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'About me' })).toHaveAttribute('href', '/');
  await expect(page.getByRole('link', { name: 'Play the game' })).toHaveAttribute('href', '/game/');
  // Nothing tells a search engine that this is a page of the site.
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('link[rel="canonical"], meta[property^="og:url"]')).toHaveCount(0);
});

test('says it in Japanese too', async ({ page }) => {
  await page.goto('/no-such-page');
  await page.getByRole('link', { name: '日本語' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await expect(page.getByRole('heading', { name: 'ページが見つかりません' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'プロフィール' })).toHaveAttribute('href', '/ja/');
  await expect(page.getByRole('link', { name: 'ゲームで遊ぶ' })).toHaveAttribute(
    'href',
    '/ja/game/',
  );
  // The file a host looks for above a wrong address under /ja/.
  await page.goto('/ja/404.html');
  await expect(page.getByRole('heading', { name: 'ページが見つかりません' })).toBeVisible();
});
