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
const missed = (page: Page) => windows(page).locator('[data-koi-missed]');
/** How the score reads while the stamp is still to be won. */
const toward = (count: number) => `${count} / ${KOI.goal}`;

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
async function cast(page: Page, comes: 'koi' | 'turtle' = 'koi', button = 'Cast') {
  await page.evaluate((roll) => window.lanternTown!.koi.rig(roll), comes === 'koi' ? 1 : 0);
  await windows(page).getByRole('button', { name: button }).click();
  await settle(page);
}

async function bank(page: Page) {
  await bankButton(page).click();
  await settle(page);
}

test('fishes, banks, earns the stamp and keeps the score', async ({ page }) => {
  await arrive(page);
  await play(page);
  await expect(banked(page)).toHaveText(toward(0));
  await expect(bankButton(page)).toHaveAttribute('aria-disabled', 'true');

  await cast(page);
  await expect(news(page)).toHaveText('A koi! Into the bucket it goes.');
  await bank(page);
  await expect(banked(page)).toHaveText(toward(1));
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
  // With the stamp won, the koi are simply counted.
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
  await expect(banked(page)).toHaveText(toward(1));
  await expect(left(page)).toHaveText(String(KOI.buckets - 2));
  await expect(bankButton(page)).toHaveAttribute('aria-disabled', 'true');

  for (let i = 2; i < KOI.buckets; i++) {
    await cast(page);
    await bank(page);
  }
  const over = windows(page).getByRole('alertdialog');
  await expect(over).toContainText('That is the day’s fishing done.');
  await expect(missed(page)).toHaveText(
    `No stamp yet. Bank ${KOI.goal} koi in one round to get it.`,
  );
  await over.getByRole('button', { name: 'Play again' }).click();
  await expect(over).toBeHidden();
  await expect(banked(page)).toHaveText(toward(0));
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
  await page.getByRole('button', { name: '遊ぶ', exact: true }).click();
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
  await expect(missed(page)).toBeHidden();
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

test('fits a small laptop window in Japanese', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 440 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/ja/game/');
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
  await page.keyboard.press('Escape');
  await walkTo(page, fisher.x, fisher.y);
  await page.locator('[data-prompt]').click();
  await page.getByRole('button', { name: '遊ぶ', exact: true }).click();
  await expect(windows(page).locator('[data-koi-cast]')).toHaveAttribute('aria-disabled', 'false');

  // Each row of the score is one line, inside its window.
  const rows = await windows(page)
    .locator('dl div')
    .evaluateAll((divs) =>
      divs.map((div) => {
        const value = div.lastElementChild!.getBoundingClientRect();
        const edge = div.closest('section')!.getBoundingClientRect().right;
        return { height: div.getBoundingClientRect().height, spare: edge - value.right };
      }),
    );
  for (const row of rows) {
    expect(row.height).toBeLessThan(30);
    expect(row.spare).toBeGreaterThanOrEqual(8);
  }

  // The window with the buttons stays under the pond, whatever it has to say.
  const pondBottom = await page.evaluate(() => {
    const canvas = document.querySelector('[data-canvas] canvas')!.getBoundingClientRect();
    // The pond ends 62 art pixels below the middle, at two screen pixels each.
    return canvas.top + window.innerHeight / 2 + 62 * 2;
  });
  const clear = async () => {
    const box = await windows(page).locator('.line').boundingBox();
    // The window's outer ring is 4 pixels wide.
    expect(box!.y - 4).toBeGreaterThanOrEqual(pondBottom);
  };
  await clear();
  await page.getByRole('button', { name: '釣る' }).click();
  await settle(page);
  await clear();
  await cast(page, 'turtle', '釣る');
  await clear();
});

/** How far the bottom window stays below the pond, which ends 62 art pixels under the middle. */
const clearance = (page: Page) =>
  page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('[data-canvas] canvas')!;
    const zoom = Number.parseFloat(canvas.style.width) / canvas.width;
    const middle = -Math.floor(-canvas.height / 2);
    const foot = canvas.getBoundingClientRect().top + (middle + 62) * zoom;
    const line = document.querySelector('[data-game-ui="koi"] .line')!;
    // The window's outer ring is 4px wide.
    return line.getBoundingClientRect().top - 4 - foot;
  });

test('keeps the pond clear of the bottom window, whatever the shape of the screen', async ({
  page,
}) => {
  await arrive(page);
  await play(page);
  // The longest news: the turtle has tipped the bucket.
  await cast(page);
  await cast(page);
  await cast(page, 'turtle');
  for (const [width, height] of [
    [700, 561],
    [700, 640],
    [900, 580],
    [1152, 700],
    [1440, 750],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => clearance(page), `${width}x${height}`).toBeGreaterThanOrEqual(0);
  }
});
