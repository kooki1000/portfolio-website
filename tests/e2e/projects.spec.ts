import { expect, test, type Page } from '@playwright/test';

const PAGES = [
  { path: '/', more: 'See more', close: 'Close' },
  { path: '/ja/', more: '詳しく見る', close: '閉じる' },
];
const POPUPS = ['ringtype', 'ai-memory-server', 'code-climb'];

const popup = (page: Page, id: string) => page.locator(`dialog#${id}`);
const project = (page: Page, id: string) =>
  page.locator('.entry.project', { has: page.locator(`a[data-popup="${id}"]`) });
const scrolled = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

/** Opens a project by a click on its corner, well away from the words that say to. */
async function open(page: Page, id: string) {
  await project(page, id).click({ position: { x: 12, y: 12 } });
  await expect(popup(page, id)).toBeVisible();
}

for (const { path, more, close } of PAGES) {
  test(`opens and closes a popup for each such project of ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('.entry.project')).toHaveCount(POPUPS.length);
    for (const id of POPUPS) {
      await expect(project(page, id).getByRole('link')).toHaveText(`${more} ▶`);
      await project(page, id).scrollIntoViewIfNeeded();
      const before = await scrolled(page);

      await open(page, id);
      await expect(page).toHaveURL(`${path}#${id}`);
      await popup(page, id).getByRole('link', { name: close }).click();
      await expect(popup(page, id)).toBeHidden();
      await expect(page).toHaveURL(path);
      expect(await scrolled(page)).toBe(before);
    }
  });
}

test('closes a popup with the back button, the Escape key or a click beside it', async ({
  page,
}) => {
  await page.goto('/');
  await project(page, 'code-climb').scrollIntoViewIfNeeded();
  const dialog = popup(page, 'code-climb');

  await open(page, 'code-climb');
  await page.goBack();
  await expect(dialog).toBeHidden();
  await page.goForward();
  await expect(dialog).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL('/');

  await open(page, 'code-climb');
  // Its own empty space is not beside it.
  await dialog.click({ position: { x: 8, y: 8 } });
  await expect(dialog).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL('/');
});

test('opens a project from its link with the keyboard, and returns to it', async ({ page }) => {
  await page.goto('/');
  const link = page.locator('a[data-popup="ai-memory-server"]');
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(popup(page, 'ai-memory-server')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(link).toBeFocused();
});

test('opens a popup from its address, over its project', async ({ page }) => {
  await page.goto('/ja/#code-climb');
  await expect(popup(page, 'code-climb')).toBeVisible();
  await popup(page, 'code-climb').getByRole('link', { name: '閉じる' }).click();
  await expect(popup(page, 'code-climb')).toBeHidden();
  await expect(page).toHaveURL('/ja/');
  await expect(project(page, 'code-climb')).toBeInViewport();
});

test('fits a popup to a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  for (const path of ['/', '/ja/']) {
    for (const id of POPUPS) {
      await page.goto(`${path}#${id}`);
      const dialog = popup(page, id);
      await expect(dialog).toBeVisible();
      await expect(dialog.locator('img')).toHaveJSProperty('complete', true);
      // It slides up as it opens.
      await dialog.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
      const box = (await dialog.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(390);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(664);
      expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
      // A popup that is taller than the screen scrolls down to its link.
      await dialog.locator('.links a').last().scrollIntoViewIfNeeded();
      await expect(dialog.locator('.links a').last()).toBeInViewport();
    }
  }
});

test.describe('without scripts', () => {
  test.use({ javaScriptEnabled: false });

  test('shows a popup at its address, and closes it', async ({ page }) => {
    await page.goto('/');
    const dialog = popup(page, 'code-climb');
    await expect(dialog).toBeHidden();
    await open(page, 'code-climb');
    await dialog.getByRole('link', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
  });
});
