import { expect, test, type Page } from '@playwright/test';
import town from '../../src/game/data/town.json' with { type: 'json' };
import { arrive, walkTo } from './visit.ts';

const monk = town.spots.find((s) => s.key === 'merge')!;
const windows = (page: Page) => page.locator('[data-game-ui="merge"]');
const score = (page: Page) => windows(page).locator('[data-score]');
const best = (page: Page) => windows(page).locator('[data-best]');
const state = (page: Page) => page.evaluate(() => window.lanternTown!.merge.state());

/** Walk up to the monk and take the offer. */
async function play(page: Page) {
  await walkTo(page, monk.x, monk.y);
  await page.locator('[data-prompt]').click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(windows(page).getByRole('heading', { name: 'Lantern Merge' })).toBeVisible();
}

/** Drop a lantern at x, from the middle of the table, and let it settle. */
const drop = (page: Page, x: number, size?: number) =>
  page.evaluate(
    ([at, give]) => {
      const merge = window.lanternTown!.merge;
      if (give !== null) merge.give(give);
      merge.drop(at!);
      merge.advance(1.5);
    },
    [x, size ?? null],
  );

test('plays a round, earns the stamp and keeps the score', async ({ page }) => {
  await arrive(page);
  await play(page);
  await expect(score(page)).toHaveText('0');

  // A click drops the lantern in hand. Two of a size join.
  await page.mouse.click(720, 300);
  await expect.poll(async () => (await state(page)).sizes.length).toBe(1);
  const [size] = (await state(page)).sizes;
  await drop(page, 0, 0);
  await drop(page, -50, 3);
  await drop(page, -50, 3);
  await expect.poll(async () => (await state(page)).sizes).toContain(4);
  expect(size).toBeLessThan(3);
  await expect(score(page)).not.toHaveText('0');

  // The biggest flies off, which is what the stamp is for.
  await drop(page, 40, 4);
  await drop(page, 40, 4);
  await expect(windows(page).getByText('Stamp earned!')).toBeVisible();
  const reached = await score(page).textContent();
  await expect(best(page)).toHaveText(reached!);

  await page.keyboard.press('Escape');
  await expect(page.getByRole('img', { name: '1 of 4 stamps' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('img', { name: '1 of 4 stamps' })).toBeVisible();
  await play(page);
  await expect(score(page)).toHaveText('0');
  await expect(best(page)).toHaveText(reached!);
});

test('ends the round when the table spills, and can start another', async ({ page }) => {
  await arrive(page);
  await play(page);
  // Lanterns dropped without a thought pile up. The same drops fall the same way every time.
  await page.evaluate(() => {
    const merge = window.lanternTown!.merge;
    for (let i = 0; i < 300 && !merge.state().over; i++) {
      merge.give(i % 5);
      merge.drop(((i * 53) % 130) - 65);
      merge.advance(0.6);
    }
    merge.advance(3);
  });
  const over = windows(page).getByRole('alertdialog');
  await expect(over).toContainText('The lanterns spilled over.');
  await over.getByRole('button', { name: 'Play again' }).click();
  await expect(over).toBeHidden();
  await expect(score(page)).toHaveText('0');
  expect((await state(page)).sizes).toEqual([]);
});

test('goes back to town, and can be turned down', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await arrive(page);
  await walkTo(page, monk.x, monk.y);
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Not now' }).click();
  await expect(page.locator('[data-message]')).toBeHidden();
  await expect(windows(page).locator('[data-merge]')).toBeHidden();

  await play(page);
  // The map stays shut while a game has the screen.
  await page.keyboard.press('KeyM');
  await expect(page.getByRole('dialog')).toBeHidden();
  // Leaving with lanterns on the table, and coming back to a clear one.
  await drop(page, 0);
  await page.getByRole('button', { name: 'Back to town' }).click();
  await expect(windows(page).locator('[data-merge]')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Map', exact: true })).toBeVisible();
  await play(page);
  expect((await state(page)).sizes).toEqual([]);
  expect(errors).toEqual([]);
});
