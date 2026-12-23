import { expect, test, type Page } from '@playwright/test';
import { DAY } from '../../src/game/data/day.ts';
import { KOI } from '../../src/game/data/koi.ts';
import town from '../../src/game/data/town.json' with { type: 'json' };
import { arrive, walkTo } from './visit.ts';

const fisher = town.spots.find((s) => s.key === 'koi')!;
const windows = (page: Page) => page.locator('[data-game-ui="koi"]');
const banked = (page: Page) => windows(page).locator('[data-koi-banked]');
const best = (page: Page) => windows(page).locator('[data-koi-best]');
const left = (page: Page) => windows(page).locator('[data-koi-left]');
const news = (page: Page) => windows(page).locator('[data-koi-news]');
const earned = (page: Page) => windows(page).locator('[data-koi-earned]');
const state = (page: Page) => page.evaluate(() => window.lanternTown!.koi.state());
const castButton = (page: Page) => windows(page).getByRole('button', { name: 'Cast' });
const bankButton = (page: Page) => windows(page).getByRole('button', { name: 'Bank it' });

/** Walk up to the fisher and take the offer. */
async function play(page: Page) {
  await walkTo(page, fisher.x, fisher.y);
  await page.locator('[data-prompt]').click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(windows(page).getByRole('heading', { name: 'Greedy Koi' })).toBeVisible();
  // The line can be cast once the round is ready.
  await expect(castButton(page)).toHaveAttribute('aria-disabled', 'false');
}

/** Let what is being shown finish. */
const settle = (page: Page) => page.evaluate(() => window.lanternTown!.koi.advance(2));

/** Cast the line, deciding what comes: a koi, or the turtle. */
async function cast(page: Page, comes: 'koi' | 'turtle' = 'koi') {
  await page.evaluate((roll) => window.lanternTown!.koi.rig(roll), comes === 'koi' ? 1 : 0);
  await castButton(page).click();
  await settle(page);
}

async function bank(page: Page) {
  await bankButton(page).click();
  await settle(page);
}

test('fishes, banks, earns the stamp and keeps the score', async ({ page }) => {
  await arrive(page);
  await play(page);
  await expect(banked(page)).toHaveText('0');
  await expect(bankButton(page)).toHaveAttribute('aria-disabled', 'true');

  await cast(page);
  await expect(news(page)).toHaveText('A koi! Into the bucket it goes.');
  await bank(page);
  await expect(banked(page)).toHaveText('1');
  await expect(left(page)).toHaveText(String(KOI.buckets - 1));
  await expect(earned(page)).toBeHidden();

  for (let i = 1; i < KOI.goal; i++) await cast(page);
  await bank(page);
  await expect(banked(page)).toHaveText(String(KOI.goal));
  await expect(earned(page)).toHaveText('Stamp earned!');
  await expect(best(page)).toHaveText(String(KOI.goal));

  await page.keyboard.press('Escape');
  await expect(page.getByRole('img', { name: '1 of 4 stamps' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('img', { name: '1 of 4 stamps' })).toBeVisible();
  await play(page);
  await expect(banked(page)).toHaveText('0');
  await expect(best(page)).toHaveText(String(KOI.goal));
  await expect(earned(page)).toBeHidden();
});

test('loses the bucket to the turtle, and ends the round after the last one', async ({ page }) => {
  await arrive(page);
  await play(page);
  await cast(page);
  await bank(page);
  await cast(page);
  await cast(page);
  await cast(page, 'turtle');
  await expect(news(page)).toHaveText('The turtle tipped your bucket! Koi lost: 2.');
  await expect(banked(page)).toHaveText('1');
  await expect(left(page)).toHaveText(String(KOI.buckets - 2));
  await expect(bankButton(page)).toHaveAttribute('aria-disabled', 'true');

  for (let i = 2; i < KOI.buckets; i++) {
    await cast(page);
    await bank(page);
  }
  const over = windows(page).getByRole('alertdialog');
  await expect(over).toContainText('That is the day’s fishing done.');
  await over.getByRole('button', { name: 'Play again' }).click();
  await expect(over).toBeHidden();
  await expect(banked(page)).toHaveText('0');
  await expect(left(page)).toHaveText(String(KOI.buckets));
});

test('casts by the mouse alone, and waits for one cast before the next', async ({ page }) => {
  await arrive(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await play(page);
  const button = castButton(page);
  await button.click();
  await expect(button).toHaveAttribute('aria-disabled', 'true');
  // The first cast into an empty bucket is always safe.
  await expect.poll(async () => (await state(page)).busy).toBe(false);
  await expect(news(page)).toHaveText('A koi! Into the bucket it goes.');
  expect((await state(page)).bucket).toBe(1);
  // A click on the pond does nothing, so a stray one can't lose the bucket.
  await page.mouse.click(720, 400);
  expect(await state(page)).toMatchObject({ bucket: 1, busy: false });
});

test('goes back to town part way through, and starts afresh', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await arrive(page);
  await walkTo(page, fisher.x, fisher.y);
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Not now' }).click();
  await expect(windows(page)).toBeHidden();

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await play(page);
  await castButton(page).click();
  await page.getByRole('button', { name: 'Back to town' }).click();
  await expect(windows(page)).toBeHidden();
  await expect(page.getByRole('button', { name: 'Map', exact: true })).toBeVisible();
  await play(page);
  expect(await state(page)).toMatchObject({ banked: 0, bucket: 0, busy: false });
  expect(errors).toEqual([]);
});

test('plays in Japanese', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/ja/game/');
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
  await page.keyboard.press('Escape');
  await walkTo(page, fisher.x, fisher.y);
  await page.locator('[data-prompt]').click();
  await page.getByRole('button', { name: '遊ぶ' }).click();
  await expect(page.getByRole('heading', { name: '欲ばり鯉' })).toBeVisible();
  await page.getByRole('button', { name: '釣る' }).click();
  await expect(news(page)).toHaveText('鯉が釣れました！');
});

test('tells of a stamp won with the last bucket', async ({ page }) => {
  await arrive(page);
  await play(page);
  for (let i = 1; i < KOI.buckets; i++) {
    await cast(page);
    await bank(page);
  }
  for (let i = KOI.buckets - 1; i < KOI.goal; i++) await cast(page);
  await bank(page);
  await expect(windows(page).getByRole('alertdialog')).toBeVisible();
  await expect(earned(page)).toHaveText('Stamp earned!');
  await expect(earned(page)).toBeVisible();
  await expect(castButton(page)).toHaveAttribute('aria-disabled', 'true');
});

test('lights the pond and brings evening closer with its stamp', async ({ page }) => {
  await arrive(page);
  const clock = () => page.evaluate(() => window.lanternTown!.day.state().clock);
  await play(page);
  const before = await clock();
  for (let i = 0; i < KOI.goal; i++) await cast(page);
  await bank(page);
  await expect(earned(page)).toBeVisible();
  // Once, however many more are banked.
  expect((await clock()) - before).toBeGreaterThanOrEqual(DAY.stamp);
  const won = await clock();
  await cast(page);
  await bank(page);
  expect((await clock()) - won).toBeLessThan(DAY.stamp);
});
