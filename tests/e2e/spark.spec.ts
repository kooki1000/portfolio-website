import { expect, test, type Page } from '@playwright/test';
import { SPARK } from '../../src/game/data/spark.ts';
import town from '../../src/game/data/town.json' with { type: 'json' };
import { SparkRules } from '../../src/game/logic/spark.ts';
import { arrive, walkTo } from './visit.ts';

const maker = town.spots.find((s) => s.key === 'spark')!;
const windows = (page: Page) => page.locator('[data-game-ui="spark"]');
const lit = (page: Page) => windows(page).locator('[data-spark-lit]');
const best = (page: Page) => windows(page).locator('[data-spark-best]');
const over = (page: Page) => windows(page).getByRole('alertdialog');
const state = (page: Page) => page.evaluate(() => window.lanternTown!.spark.state());

/** Walk up to the firework maker and take the offer. */
async function play(page: Page) {
  await walkTo(page, maker.x, maker.y);
  await page.locator('[data-prompt]').click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(windows(page).getByRole('heading', { name: 'One-Spark Fireworks' })).toBeVisible();
}

/** Play the round of this seed to its end, striking the middle of the sky after a moment. */
const round = (page: Page, seed: number) =>
  page.evaluate(
    ([from, x, y]) => {
      const spark = window.lanternTown!.spark;
      spark.restart(from);
      spark.advance(2);
      spark.strike(x, y);
      spark.advance(30);
    },
    [seed, SPARK.sky.width / 2, SPARK.sky.height / 2],
  );

/** A round that a spark struck in the corner at once does not win, and how many it lights. */
function losingRound() {
  for (let seed = 1; ; seed++) {
    const rules = new SparkRules(SPARK, seed);
    rules.strike(0, 0);
    for (let i = 0; i < 1800; i++) rules.step(1 / 60);
    if (!rules.won) return { seed, count: rules.lit };
  }
}

/** Where a point of the sky is on the screen, in CSS pixels. */
async function onScreen(page: Page, x: number, y: number) {
  const { sky } = await state(page);
  // The canvas is drawn a whole number of times larger than its picture.
  const zoom = await page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('[data-canvas] canvas')!;
    return canvas.getBoundingClientRect().width / canvas.width;
  });
  return { x: (sky.x + x) * zoom, y: (sky.y + y) * zoom };
}

test('lights the sky from one click, earns the stamp and keeps the best', async ({ page }) => {
  await arrive(page);
  await play(page);
  await expect(lit(page)).toHaveText('0');

  // Find a round that wins, as most do, so the test does not rest on one seed's luck.
  let seed = 0;
  do {
    await round(page, ++seed);
  } while ((await state(page)).lit < SPARK.goal && seed < 10);
  const count = (await state(page)).lit;
  expect(count).toBeGreaterThanOrEqual(SPARK.goal);
  await expect(lit(page)).toHaveText(String(count));
  await expect(over(page)).toContainText(`You lit ${count} of ${SPARK.shells} shells.`);
  await expect(over(page)).not.toContainText('more would have');
  const highest = await best(page).textContent();

  await page.keyboard.press('Escape');
  await expect(page.getByRole('img', { name: '1 of 4 stamps' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('img', { name: '1 of 4 stamps' })).toBeVisible();
  await play(page);
  await expect(lit(page)).toHaveText('0');
  await expect(best(page)).toHaveText(highest!);
});

test('takes one real click in the sky, and offers another round', async ({ page }) => {
  await arrive(page);
  await play(page);
  // A click beside the sky does not use up the spark.
  const beside = await onScreen(page, SPARK.sky.width / 2, SPARK.sky.height + 12);
  await page.mouse.click(beside.x, beside.y);
  expect((await state(page)).phase).toBe('ready');

  const middle = await onScreen(page, SPARK.sky.width / 2, SPARK.sky.height / 2);
  await page.mouse.move(middle.x, middle.y);
  await page.mouse.click(middle.x, middle.y);
  expect((await state(page)).phase).toBe('burning');
  await page.evaluate(() => window.lanternTown!.spark.advance(30));
  await expect(over(page)).toContainText(`of ${SPARK.shells} shells.`);
  await over(page).getByRole('button', { name: 'Play again' }).click();
  await expect(over(page)).toBeHidden();
  await expect(lit(page)).toHaveText('0');
  const fresh = await state(page);
  expect(fresh.phase).toBe('ready');
  expect(fresh.shells.filter((shell) => shell.lit)).toEqual([]);
});

test('says how far off the stamp was, and goes back to town', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await arrive(page);
  await play(page);
  const { seed, count } = losingRound();
  await page.evaluate((from) => {
    const spark = window.lanternTown!.spark;
    spark.restart(from);
    spark.strike(0, 0);
    spark.advance(30);
  }, seed);
  await expect(over(page)).toContainText(`${SPARK.goal - count} more would have earned the stamp.`);
  await over(page).getByRole('button', { name: 'Back to town' }).click();
  await expect(windows(page)).toBeHidden();
  await expect(page.getByRole('img', { name: '0 of 4 stamps' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Map', exact: true })).toBeVisible();
  await play(page);
  expect((await state(page)).phase).toBe('ready');
  await expect(over(page)).toBeHidden();
  expect(errors).toEqual([]);
});

test('keeps the sky and its frame clear of the windows, in small windows too', async ({ page }) => {
  await arrive(page);
  await play(page);
  const { width, height } = SPARK.sky;
  // Resized while the game is open, across the sizes where the menu changes shape.
  for (const size of [
    { width: 1280, height: 720 },
    { width: 1152, height: 700 },
    { width: 1000, height: 440 },
    { width: 700, height: 440 },
    { width: 700, height: 561 },
    { width: 700, height: 600 },
  ]) {
    await page.setViewportSize(size);
    await expect(async () => {
      const corner = await onScreen(page, -SPARK.frame, -SPARK.frame);
      const far = await onScreen(page, width + SPARK.frame, height + SPARK.frame);
      expect(corner.x).toBeGreaterThanOrEqual(-1);
      expect(corner.y).toBeGreaterThanOrEqual(-1);
      expect(far.x).toBeLessThanOrEqual(size.width + 1);
      expect(far.y).toBeLessThanOrEqual(size.height + 1);
      for (const window of ['[data-spark-score]', '.commands']) {
        const box = (await page.locator(window).boundingBox())!;
        const across = Math.min(far.x, box.x + box.width) - Math.max(corner.x, box.x);
        const down = Math.min(far.y, box.y + box.height) - Math.max(corner.y, box.y);
        expect(Math.min(across, down), `${window} at ${size.width} x ${size.height}`).toBeLessThan(
          2,
        );
      }
    }).toPass();
  }
});
