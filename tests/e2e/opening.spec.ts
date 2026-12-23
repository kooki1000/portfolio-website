import { expect, test, type Page } from '@playwright/test';
import { redrawn, skipOpening, walkTo } from './visit.ts';

const caption = (page: Page) => page.locator('[data-scene-caption]');
const count = (page: Page) => page.locator('[data-scene-count]');
const ready = (page: Page) =>
  expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');

test('plays five captioned scenes before a first visit, then says what to do', async ({ page }) => {
  await page.goto('/game/');
  await ready(page);
  const captions = [
    'The town is getting ready',
    'the ground begins to shake',
    'A very big guest has arrived',
    'can’t keep up',
    'let the festival begin',
  ];
  for (const [i, words] of captions.entries()) {
    await expect(caption(page)).toContainText(words);
    await expect(count(page)).toHaveText(`${i + 1} / 5`);
    // The town's own windows are put away.
    await expect(page.locator('[data-minimap]')).toBeHidden();
    // Long enough for the press not to be taken as a double click.
    await page.waitForTimeout(500);
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('[data-opening]')).toBeHidden();
  await expect(page.locator('[data-open-settings]')).toBeVisible();
  await expect(page.locator('[data-said]')).toContainText('The Big Guest is waiting');
});

test('moves on by itself', async ({ page }) => {
  await page.goto('/game/');
  await ready(page);
  await expect(count(page)).toHaveText('2 / 5', { timeout: 10_000 });
});

test('can be skipped, and does not come back to a returning visitor', async ({ page }) => {
  await page.goto('/game/');
  await skipOpening(page);
  // Through the welcome, which is when the visit is first kept.
  await page.keyboard.press('Escape');
  await page.reload();
  await ready(page);
  await redrawn(page);
  await expect(page.locator('[data-opening]')).toBeHidden();
});

test('does not come back to a visitor who leaves during the welcome', async ({ page }) => {
  await page.goto('/game/');
  await ready(page);
  await expect(count(page)).toBeVisible();
  // Watched to the end, or skipped: either way it has been seen.
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-said]')).toContainText('The Big Guest');
  await page.reload();
  await ready(page);
  await redrawn(page);
  await expect(page.locator('[data-opening]')).toBeHidden();
  await expect(page.locator('[data-said]')).toContainText('The Big Guest');
});

test('is in Japanese too, and offers the other language', async ({ page }) => {
  await page.goto('/ja/game/');
  await ready(page);
  await expect(caption(page)).toContainText('提灯祭りの支度');
  await page.locator('[data-opening]').getByRole('link', { name: 'EN' }).click();
  await ready(page);
  await expect(caption(page)).toContainText('getting ready');
});

test('introduces the Big Guest, who can be talked to in town', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/game/');
  await skipOpening(page);
  await page.keyboard.press('Escape');
  await walkTo(page, 690, 440);
  await redrawn(page);
  await page.locator('[data-prompt]').click();
  await expect(page.locator('[data-said]')).toContainText('stomach growls');
});
