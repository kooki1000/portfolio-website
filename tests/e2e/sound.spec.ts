import { expect, test, type Page } from '@playwright/test';
import town from '../../src/game/data/town.json' with { type: 'json' };
import { arrive, openSettings, walkTo } from './visit.ts';

const menu = (page: Page) => page.getByRole('dialog', { name: 'Settings' });
const option = (page: Page, name: 'On' | 'Off') => menu(page).getByRole('button', { name });

/**
 * Count the tones and hisses that are started, which is all that sound is made of. The music is
 * turned right down, to count the effects alone; music.spec.ts sees to it.
 */
async function listen(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('lantern-town-music', '0');
    const count = window as unknown as { heard: number };
    count.heard = 0;
    for (const node of [OscillatorNode, AudioBufferSourceNode]) {
      const start = node.prototype.start;
      node.prototype.start = function (this: AudioScheduledSourceNode, when?: number) {
        count.heard++;
        start.call(this, when);
      };
    }
  });
}
const heard = (page: Page) => page.evaluate(() => (window as unknown as { heard: number }).heard);

async function use(page: Page, key: string) {
  const spot = town.spots.find((s) => s.key === key)!;
  await walkTo(page, spot.x, spot.y);
  await page.locator('[data-prompt]').click();
}

test('is heard until it is switched off, and stays off', async ({ page }) => {
  await listen(page);
  await arrive(page);
  await use(page, 'chime0');
  await expect.poll(() => heard(page)).toBeGreaterThan(0);

  await openSettings(page);
  await expect(option(page, 'On')).toHaveAttribute('aria-pressed', 'true');
  await option(page, 'Off').click();
  await expect(option(page, 'Off')).toHaveAttribute('aria-pressed', 'true');
  await expect(option(page, 'On')).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('Escape');

  const before = await heard(page);
  await use(page, 'chime1');
  await expect(page.locator('[data-message]')).toBeVisible();
  expect(await heard(page)).toBe(before);

  // The next visit remembers, and so does one that has started over.
  await page.reload();
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
  await openSettings(page);
  await expect(option(page, 'Off')).toHaveAttribute('aria-pressed', 'true');
  await menu(page).getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: 'Start over' }).click();
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
  await openSettings(page);
  await expect(option(page, 'Off')).toHaveAttribute('aria-pressed', 'true');
  expect(await heard(page)).toBe(0);
});

test('can be switched off and on again during a game', async ({ page }) => {
  await listen(page);
  await arrive(page);
  await use(page, 'merge');
  await page.getByRole('button', { name: 'Play', exact: true }).click();

  await openSettings(page);
  await option(page, 'Off').click();
  await page.keyboard.press('Escape');
  const quiet = await heard(page);
  await page.evaluate(() => window.lanternTown!.merge.drop(0));
  expect(await heard(page)).toBe(quiet);

  await openSettings(page);
  await option(page, 'On').click();
  // Switching it on is heard at once.
  await expect.poll(() => heard(page)).toBeGreaterThan(quiet);
  await page.keyboard.press('Escape');
  const before = await heard(page);
  await page.evaluate(() => {
    // The table takes a moment before the next lantern can be dropped.
    window.lanternTown!.merge.advance(2);
    window.lanternTown!.merge.drop(20);
  });
  await expect.poll(() => heard(page)).toBeGreaterThan(before);
});
