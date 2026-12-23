import { expect, test, type Page } from '@playwright/test';
import rooms from '../../src/game/data/rooms.json' with { type: 'json' };
import town from '../../src/game/data/town.json' with { type: 'json' };
import { arrive, offer, openSettings, redrawn, walkTo } from './visit.ts';

const part = (page: Page) => page.locator('[data-part]');
/** The time of day chosen in the settings, whether or not they are open. */
const time = (page: Page) => page.locator('[data-mode][aria-pressed="true"]');
const news = (page: Page) => page.locator('[data-news]');
const hint = (page: Page) => page.locator('[data-hint]');
const said = (page: Page) => page.locator('[data-typed]');
const spot = (key: string) => town.spots.find((s) => s.key === key)!;
const day = (page: Page) => page.evaluate(() => window.lanternTown!.day.state());
const pass = (page: Page, seconds: number) =>
  page.evaluate((by) => window.lanternTown!.day.pass(by), seconds);

test('passes from afternoon through evening into night, and says so', async ({ page }) => {
  await arrive(page);
  await expect(part(page)).toHaveText('Afternoon');
  await pass(page, 30);
  await expect(part(page)).toHaveText('Evening');
  await expect(news(page)).toHaveText('The sun is setting.');
  await pass(page, 40);
  await expect(part(page)).toHaveText('Night');
  await expect(news(page)).toContainText('Night falls');
});

test('lets the visitor hold the day or the night, and remembers it', async ({ page }) => {
  await arrive(page);
  await expect(time(page)).toHaveText('Auto');
  await page.keyboard.press('KeyN');
  await expect(time(page)).toHaveText('Day');
  await openSettings(page);
  // The town turns behind the menu, which stays open.
  await page.getByRole('button', { name: 'Night', exact: true }).click();
  await expect(time(page)).toHaveText('Night');
  await expect(part(page)).toHaveText('Night');
  await page.getByRole('button', { name: 'Close' }).click();
  // Night was asked for, so it is not news.
  await expect(news(page)).toBeHidden();
  await page.reload();
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
  await expect(time(page)).toHaveText('Night');
  await expect(part(page)).toHaveText('Night');
  await page.keyboard.press('KeyN');
  await expect(part(page)).toHaveText('Afternoon');
});

test('turns day into night when the temple bell is rung', async ({ page }) => {
  const bell = rooms.rooms.temple.spots.find((s) => s.key === 'bell')!;
  await arrive(page);
  await walkTo(page, spot('temple').x, spot('temple').y);
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-game]')).toHaveAttribute('data-room', 'temple');
  // The bell hangs in the hall, past the welcome, which comes with the room's picture.
  await expect(page.locator('[data-message]')).toBeVisible();
  await page.keyboard.press('Escape');
  await walkTo(page, bell.x, bell.y);
  await expect(page.locator('[data-prompt]')).toHaveText('Ring the bell ⏎');
  await page.keyboard.press('Enter');
  await expect(said(page)).toContainText('Night falls at once');
  await expect(part(page)).toHaveText('Night');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Enter');
  await expect(said(page)).toContainText('Day returns');
  await expect(part(page)).toHaveText('Afternoon');
});

/** A visitor who has had the festival, so that the pointer is for the stamps still to win. */
async function afterFestival(page: Page) {
  const [x, y] = town.start;
  await page.addInitScript(
    (save) => localStorage.setItem('lantern-town', save),
    JSON.stringify({ version: 1, x, y, stamps: [], festival: true }),
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/game/');
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
}

test('keeps the pointer to the next stamp off what is offered underfoot', async ({ page }) => {
  // A small window, where the corner windows leave the pointer only the middle.
  await page.setViewportSize({ width: 720, height: 450 });
  await afterFestival(page);
  const prompt = page.locator('[data-prompt]');
  for (const key of ['sign', 'cats', 'well']) {
    const { x, y } = spot(key);
    await walkTo(page, x, y);
    await redrawn(page);
    await expect(prompt, key).toBeVisible();
    await expect(hint(page), key).toBeVisible();
    const offer = (await prompt.boundingBox())!;
    const pointer = (await hint(page).boundingBox())!;
    const apart =
      pointer.x >= offer.x + offer.width ||
      pointer.x + pointer.width <= offer.x ||
      pointer.y >= offer.y + offer.height ||
      pointer.y + pointer.height <= offer.y;
    expect(apart, key).toBe(true);
  }
});

test('points to the Big Guest while they are hungry', async ({ page }) => {
  await arrive(page);
  // The Big Guest stands in sight of the start, so walk to the far end of town.
  await walkTo(page, spot('wish').x, spot('wish').y);
  await expect(hint(page)).toHaveText('Feed the Big Guest');
  // Following the pointer walks up to them, who asks for help.
  await hint(page).click();
  await page.evaluate(() => window.lanternTown!.advance(30));
  await expect(await offer(page)).toBeVisible();
});

test('points to the next stamp until it is won, which brings evening closer', async ({ page }) => {
  await afterFestival(page);
  await expect(hint(page)).toHaveText('Next stamp: Temple courtyard');
  const before = (await day(page)).clock;
  // Following the pointer walks up to the monk, who offers the game.
  await hint(page).click();
  await page.evaluate(() => window.lanternTown!.advance(30));
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.evaluate(() => {
    const { merge } = window.lanternTown!;
    for (const seconds of [1.5, 2]) {
      merge.give(4);
      merge.drop(0);
      merge.advance(seconds);
    }
  });
  await expect(page.locator('[data-game-ui="merge"] [data-earned]')).toBeVisible();
  await page.keyboard.press('Escape');
  expect((await day(page)).clock).toBeGreaterThanOrEqual(before + 45);
  await expect(part(page)).not.toHaveText('Afternoon');
  await walkTo(page, town.start[0], town.start[1]);
  // Give the town two frames to redraw what it shows.
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  // Another game's keeper may be pointed to now, but not this one.
  await expect(hint(page).filter({ visible: true, hasText: 'Temple courtyard' })).toHaveCount(0);
});

test('leaves the picture alone when motion is reduced, by day and by night', async ({ page }) => {
  await arrive(page);
  // The town itself, with everything over it hidden.
  const picture = () =>
    page.screenshot({ style: '[data-game] > :not([data-canvas]) { visibility: hidden; }' });
  for (const time of ['day', 'night']) {
    if (time === 'night') {
      await page.keyboard.press('KeyN');
      await page.keyboard.press('KeyN');
      await expect(page.locator('[data-part]')).toHaveText('Night');
    }
    // Long enough for the clock to move the light on, or a lamp to waver, if it were going to.
    await page.waitForTimeout(500);
    const before = await picture();
    await page.waitForTimeout(1700);
    expect((await picture()).equals(before), time).toBe(true);
  }
});
