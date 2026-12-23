/* Steps shared by the browser tests. */
import { expect, type Page } from '@playwright/test';

/** On a first visit the opening comes before anything else. */
export async function skipOpening(page: Page) {
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
  await page.locator('[data-scene-skip]').click();
  await expect(page.locator('[data-opening]')).toBeHidden();
}

/** Open the town and put away the welcome. Text then appears at once, not letter by letter. */
export async function arrive(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/game/');
  await skipOpening(page);
  await page.keyboard.press('Escape');
}

export const hero = (page: Page) => page.evaluate(() => window.lanternTown!.hero());

/** Let the picture catch up, as with where the view is, after moving the visitor about. */
export const redrawn = (page: Page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );

/** How many colours the picture has, with everything over it hidden. A blank one has very few. */
export async function colours(page: Page) {
  const picture = await page.screenshot({
    style: '[data-game] > :not([data-canvas]) { visibility: hidden !important; }',
  });
  return page.evaluate(async (png) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [image.width, image.height];
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, image.height);
    return new Set(new Uint32Array(data.buffer)).size;
  }, picture.toString('base64'));
}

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

/** Read on through what is being said until the offer to play, and give back its button. */
export async function offer(page: Page, name = 'Play') {
  const button = page.getByRole('button', { name, exact: true });
  await expect(page.locator('[data-message]')).toBeVisible();
  while (!(await button.isVisible())) await page.keyboard.press('Enter');
  return button;
}
