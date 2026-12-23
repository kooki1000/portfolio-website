/* Steps shared by the browser tests. */
import { expect, type Page } from '@playwright/test';

/** Open the town and put away the welcome. Text then appears at once, not letter by letter. */
export async function arrive(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/game/');
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
  await page.keyboard.press('Escape');
}

export const hero = (page: Page) => page.evaluate(() => window.lanternTown!.hero());

/** Let the picture catch up, as with where the view is, after moving the visitor about. */
export const redrawn = (page: Page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );

export const openSettings = (page: Page) => page.locator('[data-open-settings]').click();

/** Walk somewhere without waiting for it. */
export const walkTo = (page: Page, x: number, y: number) =>
  page.evaluate(
    ([px, py]) => {
      window.lanternTown!.walkTo(px, py);
      window.lanternTown!.advance(30);
    },
    [x, y],
  );
