import { expect, test, type Page } from '@playwright/test';

/** Errors the page reports while a test runs. */
function errorsOf(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

/** How the canvas is drawn: device pixels for one art pixel, and whether it covers the window. */
function drawing(page: Page) {
  return page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    const box = canvas.getBoundingClientRect();
    return {
      across: (box.width * devicePixelRatio) / canvas.width,
      down: (box.height * devicePixelRatio) / canvas.height,
      covers: box.width >= innerWidth && box.height >= innerHeight,
    };
  });
}

async function expectWholePixels(page: Page) {
  await expect
    .poll(async () => {
      const { across, down, covers } = await drawing(page);
      const whole =
        Math.abs(across - Math.round(across)) < 0.001 && Math.abs(across - down) < 0.001;
      return whole && covers;
    })
    .toBe(true);
}

for (const path of ['/game/', '/ja/game/']) {
  test(`${path} draws the town at a whole-pixel scale`, async ({ page }, testInfo) => {
    const errors = errorsOf(page);
    await page.goto(path);
    await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
    await expectWholePixels(page);
    await testInfo.attach('town', { body: await page.screenshot(), contentType: 'image/png' });

    await page.setViewportSize({ width: 1100, height: 700 });
    await expectWholePixels(page);
    expect(errors).toEqual([]);
  });
}

test('links to the other language and to the information page', async ({ page }) => {
  await page.goto('/game/');
  await page.getByRole('link', { name: '日本語' }).click();
  await expect(page).toHaveURL(/\/ja\/game\/$/);
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
  await page.getByRole('link', { name: 'プロフィール' }).click();
  await expect(page).toHaveURL(/\/ja\/$/);
});
