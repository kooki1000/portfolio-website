import { expect, test, type Page } from '@playwright/test';
import town from '../../src/game/data/town.json' with { type: 'json' };

const PLACES = ['Temple', 'Temple courtyard', 'Hilltop', 'Rooftops', 'Pond', 'Inn', 'Item shop'];
const GAMES: Record<string, string> = {
  merge: 'Lantern Merge',
  spark: 'One-Spark Fireworks',
  koi: 'Greedy Koi',
  wish: 'Wish Lanterns',
};

async function arrive(page: Page) {
  await page.goto('/game/');
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
}

const hero = (page: Page) => page.evaluate(() => window.lanternTown!.hero());

const distanceTo = async (page: Page, x: number, y: number) => {
  const at = await hero(page);
  return Math.hypot(at.x - x, at.y - y);
};

test('walks with the arrow keys and with WASD', async ({ page }) => {
  await arrive(page);
  const [x, y] = town.start;
  await page.keyboard.down('ArrowUp');
  await expect.poll(async () => (await hero(page)).y).toBeLessThan(y - 40);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.down('KeyD');
  await expect.poll(async () => (await hero(page)).x).toBeGreaterThan(x + 2);
  await page.keyboard.up('KeyD');
});

test('walks to a clicked point', async ({ page }) => {
  await arrive(page);
  const [x, y] = [town.start[0], town.start[1] - 90];
  const click = await page.evaluate(([px, py]) => window.lanternTown!.onScreen(px, py), [x, y]);
  await page.mouse.click(click.x, click.y);
  await expect.poll(() => distanceTo(page, x, y), { timeout: 10_000 }).toBeLessThan(3);
});

test('walks to every person and thing', async ({ page }) => {
  await arrive(page);
  for (const spot of town.spots) {
    await page.evaluate(
      ([x, y]) => {
        window.lanternTown!.walkTo(x, y);
        window.lanternTown!.advance(30);
      },
      [spot.x, spot.y],
    );
    expect(await distanceTo(page, spot.x, spot.y), spot.key).toBeLessThan(spot.r);
    // The view has followed.
    const seen = await page.evaluate(
      async ([x, y]) => {
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const at = window.lanternTown!.onScreen(x, y);
        return at.x > 0 && at.y > 0 && at.x < innerWidth && at.y < innerHeight;
      },
      [spot.x, spot.y],
    );
    expect(seen, `${spot.key} is off the screen`).toBe(true);
  }
});

test('names the places', async ({ page }) => {
  await arrive(page);
  const plates = page.locator('[data-plate]');
  await expect(plates).toHaveText(PLACES);
});

test('jumps from the map to each game', async ({ page }) => {
  await arrive(page);
  for (const [game, , x, y] of town.places as [string, string, number, number][]) {
    await page.keyboard.press('KeyM');
    const map = page.getByRole('dialog', { name: 'Town map' });
    await expect(map).toBeVisible();
    await map.getByRole('button', { name: GAMES[game] }).click();
    await expect(map).toBeHidden();
    expect(await distanceTo(page, x, y)).toBeLessThan(1);
  }
});

test('holds the town still while the map is open', async ({ page }) => {
  await arrive(page);
  const map = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  await expect(map).toBeVisible();
  const before = await hero(page);
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(300);
  await page.keyboard.up('ArrowUp');
  expect(await hero(page)).toEqual(before);
  await page.keyboard.press('Escape');
  await expect(map).toBeHidden();
  await page.getByRole('button', { name: 'You are here' }).click();
  await expect(map).toBeVisible();
  await map.getByRole('button', { name: 'Close' }).click();
  await expect(map).toBeHidden();
});

test('keeps the map pins apart in short windows', async ({ page }) => {
  await arrive(page);
  for (const [width, height] of [
    [1440, 900],
    [1280, 650],
    [1280, 500],
  ]) {
    await page.setViewportSize({ width, height });
    await page.keyboard.press('KeyM');
    const boxes = await page
      .locator('[data-pin]')
      .evaluateAll((pins) => pins.map((pin) => pin.getBoundingClientRect().toJSON()));
    const picture = (await page.locator('[data-map] canvas').boundingBox())!;
    for (const [i, a] of boxes.entries()) {
      expect(a.top, `a pin leaves the map at ${height}`).toBeGreaterThanOrEqual(picture.y - 1);
      for (const b of boxes.slice(i + 1)) {
        const overlap =
          a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        expect(overlap, `pins overlap at ${width} x ${height}`).toBe(false);
      }
    }
    await page.keyboard.press('KeyM');
  }
});
