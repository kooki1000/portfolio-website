import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { SECTION_IDS } from '../../src/lib/sections';
import { START, STOPS } from '../../src/lib/walk';

const PAGES = [
  { path: '/', game: '/game/', menu: 'Game', button: 'Play the game', note: 'Made for a laptop' },
  { path: '/ja/', game: '/ja/game/', menu: 'ゲーム', button: 'ゲームで遊ぶ', note: 'パソコン向け' },
];

for (const { path, game, menu, button, note } of PAGES) {
  test(`links to the game from ${path}, at every size`, async ({ page }) => {
    await page.goto(path);
    await page.getByRole('link', { name: menu, exact: true }).click();
    await expect(page).toHaveURL(game);

    // The projects in the text link to the game too, so the button is found by its class.
    const play = page.locator('a.play');

    // A smaller window has a link at the top and a button under the text in place of the menu.
    await page.setViewportSize({ width: 1000, height: 700 });
    await page.goto(path);
    await expect(play).toBeVisible();
    await expect(play).toContainText(button);
    await expect(page.getByText(note)).toBeHidden();
    await page.getByRole('link', { name: menu, exact: true }).click();
    await expect(page).toHaveURL(game);
    await page.goto(path);

    // A phone has only the button, which says what the game is made for.
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('link', { name: menu, exact: true })).toBeHidden();
    await expect(page.getByText(note)).toBeVisible();
    await play.click();
    await expect(page).toHaveURL(game);
  });
}

/** Where the hero is in the town, how they are standing and the town row at the top of the screen. */
const town = (page: Page) =>
  page.evaluate(() => {
    const read = (selector: string, name: string) =>
      Number(document.querySelector<HTMLElement>(selector)!.style.getPropertyValue(name));
    return {
      x: read('[data-walker]', '--x'),
      y: read('[data-walker]', '--y'),
      step: read('[data-walker]', '--step'),
      cam: read('[data-scene]', '--cam'),
    };
  });

test('walks down the town as far as the page is scrolled, to each section in turn', async ({
  page,
}) => {
  await page.goto('/');
  const hero = page.locator('[data-walker]');
  await expect.poll(() => town(page)).toMatchObject({ x: START.x, y: START.y });

  let before = (await town(page)).cam;
  for (const id of SECTION_IDS) {
    await page.locator(`[data-nav="${id}"]`).click();
    const { x, y } = STOPS[id];
    await expect.poll(() => town(page)).toMatchObject({ x, y, step: 0 });
    // The view has followed, and the hero is clear of the menu and the window.
    const { cam } = await town(page);
    expect(cam).toBeGreaterThan(before);
    before = cam;
    await expect(hero).toBeInViewport({ ratio: 1 });
    const box = (await hero.boundingBox())!;
    for (const panel of ['.side-menu', `[data-window="${id}"]`]) {
      const other = (await page.locator(panel).boundingBox())!;
      const apart =
        box.x + box.width <= other.x ||
        other.x + other.width <= box.x ||
        box.y + box.height <= other.y ||
        other.y + other.height <= box.y;
      expect(apart, `${panel} covers the hero at ${id}`).toBe(true);
    }
  }

  // The hero only walks while the page is scrolling, and walks back on the way up.
  await page.mouse.wheel(0, -200);
  await expect.poll(async () => (await town(page)).y).toBeLessThan(STOPS.contact.y);
  await page.waitForTimeout(400);
  const stopped = await town(page);
  expect(stopped.step).toBe(0);
  await page.waitForTimeout(400);
  expect(await town(page)).toEqual(stopped);
});

test('jumps from landmark to landmark when motion is reduced', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.mouse.wheel(0, 40);
  await expect.poll(() => town(page)).toMatchObject({ x: STOPS.about.x, y: STOPS.about.y });
});

test('leaves the town still in a narrow window', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await page.goto('/');
  await page.mouse.wheel(0, 900);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
  expect((await town(page)).cam).toBe(0);
  await expect(page.locator('[data-walker]')).toBeHidden();
});

for (const { path } of PAGES) {
  test(`downloads the CV from ${path}`, async ({ page }) => {
    await page.goto(path);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('.buttons a[download]').click(),
    ]);
    expect(download.suggestedFilename()).toBe('koki-ukai-cv.pdf');
    expect(
      readFileSync(await download.path())
        .subarray(0, 5)
        .toString(),
    ).toBe('%PDF-');
  });
}
