import { expect, test, type Page } from '@playwright/test';
import { WISH } from '../../src/game/data/wish.ts';
import town from '../../src/game/data/town.json' with { type: 'json' };
import { fly, gone, launch, touches, WishRules, type Point } from '../../src/game/logic/wish.ts';
import { arrive, walkTo } from './visit.ts';

const wisher = town.spots.find((s) => s.key === 'wish')!;
const SEED = 3;
const windows = (page: Page) => page.locator('[data-game-ui="wish"]');
const field = (page: Page, name: string) => windows(page).locator(`[data-wish-${name}]`);
const state = (page: Page) => page.evaluate(() => window.lanternTown!.wish.state());
const release = (page: Page, x: number, y: number) =>
  page.evaluate(
    ([px, py]) => {
      window.lanternTown!.wish.release(px, py);
      window.lanternTown!.wish.advance(22);
    },
    [x, y],
  );

/** Walk up to the girl and take the offer. */
async function play(page: Page) {
  await walkTo(page, wisher.x, wisher.y);
  await page.locator('[data-prompt]').click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(windows(page).getByRole('heading', { name: 'Wish Lanterns' })).toBeVisible();
  await expect(field(page, 'left')).toHaveText(String(WISH.lanterns));
}

/** Pulls that do well in the sky of this seed: each the best of many for the tags still there. */
function goodPulls(seed: number): Point[] {
  const game = new WishRules(WISH, seed);
  const pulls: Point[] = [];
  while (game.ready) {
    const worth = (pull: Point) => {
      const lantern = launch(WISH, pull)!;
      const met = new Set();
      while (!gone(WISH, lantern)) {
        fly(WISH, game.winds, lantern);
        for (const tag of game.tags) if (!tag.caught && touches(WISH, lantern, tag)) met.add(tag);
      }
      return met.size;
    };
    let best = { x: 0, y: 30 };
    for (let x = -40; x <= 40; x += 8) {
      for (let y = 8; y <= 40; y += 8) if (worth({ x, y }) > worth(best)) best = { x, y };
    }
    pulls.push(best);
    game.release(best);
    while (game.flight) game.step();
  }
  return pulls;
}

/** Pull and let go with the mouse, from beside the sky. */
async function drag(page: Page, pull: Point) {
  const zoom = await page.evaluate(
    () => window.lanternTown!.onScreen(100, 0).x / 100 - window.lanternTown!.onScreen(0, 0).x / 100,
  );
  const size = page.viewportSize()!;
  const [x, y] = [size.width / 2, size.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + pull.x * zoom, y + pull.y * zoom, { steps: 4 });
  await page.mouse.up();
}

test('floats lanterns with the mouse, earns the stamp and keeps the score', async ({ page }) => {
  await arrive(page);
  await play(page);
  await page.evaluate((seed) => window.lanternTown!.wish.reset(seed), SEED);
  await expect(field(page, 'tags')).toHaveText(`0 / ${WISH.goal}`);

  const [first, ...rest] = goodPulls(SEED);
  await drag(page, first);
  await expect.poll(async () => (await state(page)).flying).toBe(true);
  await expect(field(page, 'left')).toHaveText(String(WISH.lanterns - 1));
  await page.evaluate(() => window.lanternTown!.wish.advance(22));
  for (const pull of rest) {
    await drag(page, pull);
    await page.evaluate(() => window.lanternTown!.wish.advance(22));
  }

  await expect(windows(page).getByRole('alertdialog')).toBeVisible();
  expect((await state(page)).caught).toBeGreaterThanOrEqual(WISH.goal);
  const reached = await field(page, 'score').textContent();
  expect(Number(reached)).toBeGreaterThan(0);
  await expect(field(page, 'best')).toHaveText(reached!);
  await expect(field(page, 'seal')).toHaveClass(/got/);

  await page.keyboard.press('Escape');
  await expect(page.getByRole('img', { name: '1 of 4 stamps' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('img', { name: '1 of 4 stamps' })).toBeVisible();
  await play(page);
  await expect(field(page, 'score')).toHaveText('0');
  await expect(field(page, 'best')).toHaveText(reached!);
  // Once the stamp is won, the tags are simply counted.
  await expect(field(page, 'tags')).toHaveText('0');
});

test('says so when a stamp is earned', async ({ page }) => {
  await arrive(page);
  await play(page);
  await page.evaluate((seed) => window.lanternTown!.wish.reset(seed), SEED);
  for (const { x, y } of goodPulls(SEED)) {
    await release(page, x, y);
    if ((await state(page)).caught >= WISH.goal) break;
  }
  await expect(field(page, 'earned')).toHaveText('Stamp earned!');
});

test('keeps the lantern on a click, and ends the round with the last one', async ({ page }) => {
  await arrive(page);
  await play(page);
  await page.evaluate((seed) => window.lanternTown!.wish.reset(seed), SEED);
  await page.mouse.click(720, 300);
  expect(await state(page)).toMatchObject({ flying: false, left: WISH.lanterns });

  for (let i = 0; i < WISH.lanterns; i++) await release(page, 0, 12);
  const over = windows(page).getByRole('alertdialog');
  await expect(over).toContainText('All your lanterns are away.');
  await expect(over).toContainText(`Catch ${WISH.goal} tags`);
  await over.getByRole('button', { name: 'Play again' }).click();
  await expect(over).toBeHidden();
  expect(await state(page)).toMatchObject({ score: 0, caught: 0, left: WISH.lanterns });
});

test('goes back to town, and can be turned down', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await arrive(page);
  await walkTo(page, wisher.x, wisher.y);
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Not now' }).click();
  await expect(page.locator('[data-message]')).toBeHidden();
  await expect(field(page, 'panel')).toBeHidden();

  await play(page);
  // Leaving with a lantern in the air, and coming back to a fresh sky.
  await page.evaluate(() => window.lanternTown!.wish.release(0, 30));
  await page.getByRole('button', { name: 'Back to town' }).click();
  await expect(field(page, 'panel')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Map', exact: true })).toBeVisible();
  await play(page);
  expect(await state(page)).toMatchObject({ flying: false, left: WISH.lanterns });
  expect(errors).toEqual([]);
});

test('is played in Japanese too', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/ja/game/');
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
  await page.keyboard.press('Escape');
  await walkTo(page, wisher.x, wisher.y);
  await page.locator('[data-prompt]').click();
  await page.getByRole('button', { name: '遊ぶ', exact: true }).click();
  await expect(windows(page).getByRole('heading', { name: '願いの提灯' })).toBeVisible();
  await expect(field(page, 'panel')).toContainText(`短冊を${WISH.goal}枚`);
});
