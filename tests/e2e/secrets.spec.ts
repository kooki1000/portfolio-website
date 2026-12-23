import { expect, test, type Page } from '@playwright/test';
import town from '../../src/game/data/town.json' with { type: 'json' };
import { arrive, openSettings, redrawn, walkTo } from './visit.ts';

const count = (page: Page) => page.locator('[data-secrets]');
const said = (page: Page) => page.locator('[data-said]');

/** Walk up to something and check it. */
async function check(page: Page, key: string) {
  const spot = town.spots.find((s) => s.key === key)!;
  await walkTo(page, spot.x, spot.y);
  await page.locator('[data-prompt]').click();
}

test('counts the seven secrets as they are found, and keeps them', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await arrive(page);
  await expect(count(page)).toBeHidden();

  await check(page, 'boat');
  await expect(said(page)).toContainText('One bird wakes up and dives in.');
  await expect(count(page)).toHaveText('1 of 7 secrets found');
  await page.keyboard.press('Escape');

  await check(page, 'lanternA');
  await expect(said(page)).toContainText('marked “Tech”. It glows faintly');
  await page.keyboard.press('Escape');
  await expect(count(page)).toHaveText('1 of 7 secrets found');
  await check(page, 'lanternB');
  await expect(said(page)).toContainText('“Business” shines brightly');
  await page.keyboard.press('Enter');
  await expect(said(page)).toContainText('building things, and putting them to work');
  await expect(said(page)).toContainText('A warm ray of light');
  await page.keyboard.press('Escape');
  await expect(count(page)).toHaveText('2 of 7 secrets found');

  await check(page, 'cats');
  await page.keyboard.press('Escape');
  await expect(count(page)).toHaveText('3 of 7 secrets found');

  await check(page, 'chime0');
  await page.keyboard.press('Escape');
  await check(page, 'chime2');
  await page.keyboard.press('Enter');
  await expect(said(page)).toContainText('A horse trots past!');
  await page.keyboard.press('Escape');
  await expect(count(page)).toHaveText('4 of 7 secrets found');

  await check(page, 'steamed');
  // Uncle speaks of the Big Guest first.
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Steamed' }).click();
  await expect(count(page)).toHaveText('5 of 7 secrets found');
  await page.keyboard.press('Escape');

  for (let click = 0; click < 3; click++) {
    await expect(count(page)).toHaveText('5 of 7 secrets found');
    await page.keyboard.press('Escape');
    await check(page, 'star');
  }
  await expect(said(page)).toContainText('A tiny rocket');
  await expect(count(page)).toHaveText('6 of 7 secrets found');

  // The star is on the pond's bank, so keeping still there does the last one.
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-news]')).toHaveText('Something big glides under the water.', {
    timeout: 15_000,
  });
  await expect(count(page)).toHaveText('7 of 7 secrets found');
  // Long enough for the whale to pass out of sight.
  await page.waitForTimeout(7500);

  await page.reload();
  await expect(count(page)).toHaveText('7 of 7 secrets found');
  await openSettings(page);
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: 'Start over' }).click();
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
  await expect(count(page)).toBeHidden();
  expect(errors).toEqual([]);
});

test('holds the whale still where motion is reduced', async ({ page }) => {
  // Arriving as these tests do asks for less motion.
  await arrive(page);
  const bank = town.spots.find((s) => s.key === 'star')!;
  await walkTo(page, bank.x, bank.y);
  await redrawn(page);
  // The middle of the pond, with everything over the picture hidden.
  const [x, y] = town.pond;
  const corner = (dx: number, dy: number) =>
    page.evaluate(([px, py]) => window.lanternTown!.onScreen(px, py), [x + dx, y + dy]);
  const from = await corner(-50, -20);
  const to = await corner(30, 20);
  const water = () =>
    page.screenshot({
      clip: { x: from.x, y: from.y, width: to.x - from.x, height: to.y - from.y },
      style: '[data-game] > :not([data-canvas]) { visibility: hidden !important; }',
    });
  const empty = await water();

  await expect(page.locator('[data-news]')).toHaveText('Something big glides under the water.', {
    timeout: 15_000,
  });
  // Past its fading in, and well before it fades out.
  await page.waitForTimeout(1500);
  const there = await water();
  await page.waitForTimeout(1500);
  expect((await water()).equals(there)).toBe(true);
  expect(there.equals(empty)).toBe(false);
});
