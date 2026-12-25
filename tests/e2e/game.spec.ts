import { expect, test, type Page } from '@playwright/test';
import { arrive, colours, openSettings, redrawn, skipOpening } from './visit.ts';

/** Errors the page reports while a test runs. */
function errorsOf(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

/**
 * How the canvas is drawn: device pixels for one art pixel, and whether it fits the window, covering
 * it with less than one art pixel to spare.
 */
function drawing(page: Page) {
  return page.locator('[data-canvas] canvas').evaluate((canvas: HTMLCanvasElement) => {
    const box = canvas.getBoundingClientRect();
    return {
      across: (box.width * devicePixelRatio) / canvas.width,
      down: (box.height * devicePixelRatio) / canvas.height,
      fits:
        box.width >= innerWidth &&
        box.height >= innerHeight &&
        box.width - innerWidth < box.width / canvas.width &&
        box.height - innerHeight < box.height / canvas.height,
    };
  });
}

async function expectWholePixels(page: Page) {
  await expect
    .poll(async () => {
      const { across, down, fits } = await drawing(page);
      const whole =
        Math.abs(across - Math.round(across)) < 0.001 && Math.abs(across - down) < 0.001;
      return whole && fits;
    })
    .toBe(true);
}

for (const path of ['/game/', '/ja/game/']) {
  test(`${path} draws the town at a whole-pixel scale`, async ({ page }, testInfo) => {
    const errors = errorsOf(page);
    await page.goto(path);
    await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
    await expectWholePixels(page);
    // The town is in the picture, not only the colour of the air over it.
    await redrawn(page);
    expect(await colours(page)).toBeGreaterThan(50);
    await testInfo.attach('town', { body: await page.screenshot(), contentType: 'image/png' });

    await page.setViewportSize({ width: 1100, height: 700 });
    await expectWholePixels(page);
    // A shallow window: on a high-density screen one art pixel is then one CSS pixel.
    await page.setViewportSize({ width: 900, height: 340 });
    await expectWholePixels(page);
    expect(errors).toEqual([]);
  });
}

test('links to the other language and to the information page', async ({ page }) => {
  await page.goto('/game/');
  await skipOpening(page);
  await openSettings(page);
  await page.getByRole('link', { name: '日本語' }).click();
  await expect(page).toHaveURL(/\/ja\/game\/$/);
  // The town changes its words where it is, with the settings still open.
  await page.getByRole('button', { name: '閉じる' }).click();
  await page.getByRole('link', { name: 'プロフィール' }).click();
  await expect(page).toHaveURL(/\/ja\/$/);
});

test('offers the other language while the town loads, and if it never does', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route(/ground[^/]*\.png/, async (route) => {
    await held;
    await route.abort();
  });
  await page.goto('/game/', { waitUntil: 'domcontentloaded' });
  const other = { name: '日本語' };
  await expect(page.locator('[data-loading]').getByRole('link', other)).toBeVisible();
  release();
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'failed');
  await expect(page.locator('[data-failed]').getByRole('link', other)).toBeVisible();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('says what is needed, with the way to the other language', async ({ page }) => {
    await page.goto('/game/');
    await expect(page.locator('[data-loading]')).toBeHidden();
    await page.getByRole('link', { name: '日本語' }).click();
    await expect(page).toHaveURL(/\/ja\/game\/$/);
  });
});

test('draws the town where there is no WebGL, by day and by night', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext as (...args: unknown[]) => unknown;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      ...args: unknown[]
    ) {
      return String(args[0]).includes('webgl') ? null : get.apply(this, args);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await arrive(page);
  await redrawn(page);
  expect(await colours(page), 'day').toBeGreaterThan(50);
  await page.keyboard.press('KeyN');
  await page.keyboard.press('KeyN');
  await expect(page.locator('[data-part]')).toHaveText('Night');
  await redrawn(page);
  expect(await colours(page), 'night').toBeGreaterThan(50);
});
