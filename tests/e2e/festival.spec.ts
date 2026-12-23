import { expect, test, type Page } from '@playwright/test';
import town from '../../src/game/data/town.json' with { type: 'json' };
import { hero, walkTo } from './visit.ts';

const GAMES = ['merge', 'spark', 'koi', 'wish'];

/** A visitor who comes back holding these stamps. */
async function comeBack(page: Page, stamps: string[], more: Record<string, unknown> = {}) {
  const [x, y] = town.start;
  const visit = { version: 1, x, y, stamps, clock: 90, time: 'auto', ...more };
  // Only once, so that a reload keeps what the game has saved since.
  await page.addInitScript((text) => {
    if (sessionStorage.getItem('seeded')) return;
    localStorage.setItem('lantern-town', text);
    sessionStorage.setItem('seeded', 'yes');
  }, JSON.stringify(visit));
  await page.goto('/game/');
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
}

const show = (page: Page) => page.evaluate(() => window.lanternTown!.festival.state());
const running = async (page: Page) =>
  expect.poll(async () => (await show(page)).time).not.toBeNull();
const card = (page: Page) => page.getByRole('dialog', { name: 'The lantern festival' });
const caption = (page: Page) => page.locator('[data-caption]');
const replay = (page: Page) => page.getByRole('button', { name: 'Watch the festival' });

test('begins with the last stamp, once the visitor is back in town', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await comeBack(page, ['spark', 'koi', 'wish']);
  const monk = town.spots.find((s) => s.key === 'merge')!;
  await walkTo(page, monk.x, monk.y);
  await page.locator('[data-prompt]').click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  // Two of the next to largest lantern, touching, make the one that flies.
  await page.evaluate(() => {
    window.lanternTown!.merge.give(4);
    window.lanternTown!.merge.drop(0);
    window.lanternTown!.merge.advance(2);
    window.lanternTown!.merge.give(4);
    window.lanternTown!.merge.drop(0);
    window.lanternTown!.merge.advance(4);
  });
  await expect(page.locator('[data-game]')).toHaveAttribute('data-due', 'true');
  // Not while the game has the screen.
  await page.waitForTimeout(1500);
  expect((await show(page)).time).toBeNull();

  await page.getByRole('button', { name: 'Back to town' }).click();
  await running(page);
  await expect(caption(page)).toHaveText('All four stamps! The lantern festival begins.');
  expect(errors).toEqual([]);
});

test('shows each game’s place in turn, then offers the information page', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await comeBack(page, GAMES);
  await running(page);

  // The town holds still, and only the way to the information page stays.
  const before = await hero(page);
  await page.keyboard.press('ArrowLeft', { delay: 300 });
  await page.keyboard.press('KeyM');
  expect(await hero(page)).toEqual(before);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Map', exact: true })).toBeHidden();
  await expect(page.getByRole('link', { name: 'About me' })).toBeVisible();

  for (const line of ['wish takes flight', 'up from the temple', 'every shell', 'koi leap']) {
    await page.evaluate(() => window.lanternTown!.festival.advance(3.2));
    await expect(caption(page)).toContainText(line);
  }
  await page.evaluate(() => window.lanternTown!.festival.advance(30));
  await expect(card(page)).toBeVisible();
  await expect(card(page).getByRole('link', { name: 'About me' })).toHaveAttribute('href', '/');
  await expect(card(page)).toContainText('Seven secrets are still hiding in town.');

  await page.keyboard.press('Enter');
  await expect(card(page)).toBeHidden();
  await expect(replay(page)).toBeVisible();
  expect(errors).toEqual([]);
});

test('can be skipped, is not repeated by itself and can be watched again', async ({ page }) => {
  await comeBack(page, GAMES, { secrets: ['cats'] });
  // An Escape in the first moment is left over from leaving a game. It is pressed from inside the
  // page, in the very frame the show is found to have begun.
  await page.waitForFunction(() => {
    if (window.lanternTown!.festival.state().time === null) return false;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
    return true;
  });
  expect((await show(page)).time).not.toBeNull();
  // Past that first moment by the show's own clock, which a slow machine falls behind on.
  await expect.poll(async () => (await show(page)).time).toBeGreaterThan(0.7);
  await page.keyboard.press('Escape');
  await expect(card(page)).toContainText('1 of 7 secrets found');
  await page.getByRole('button', { name: 'Stay for the festival' }).click();

  await page.reload();
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
  await page.waitForTimeout(1500);
  expect(await show(page)).toEqual({ time: null, seen: true });

  await replay(page).click();
  await running(page);
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(card(page)).toBeVisible();
});

test('has its night without changing the time the visitor chose', async ({ page }) => {
  const mode = () => page.evaluate(() => window.lanternTown!.day.state().mode);
  const kept = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('lantern-town')!).time as string);
  await comeBack(page, GAMES, { time: 'day' });
  await running(page);
  expect(await mode()).toBe('auto');
  // Leaving part way through keeps the choice too.
  expect(await kept()).toBe('day');
  await page.getByRole('button', { name: 'Skip' }).click();
  expect(await mode()).toBe('day');
  expect(await kept()).toBe('day');
});

test('waits for a visitor who is indoors to step out, and is not offered there', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // In through the door the moment the town is ready, before the show is due.
  await page.addInitScript(() => {
    const watch = new MutationObserver(() => {
      if (document.querySelector('[data-game]')?.getAttribute('data-state') !== 'ready') return;
      watch.disconnect();
      dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter' }));
    });
    watch.observe(document, { subtree: true, attributeFilter: ['data-state'] });
  });
  const door = town.spots.find((s) => s.key === 'inn')!;
  await comeBack(page, GAMES, { x: door.x, y: door.y });
  const game = page.locator('[data-game]');
  await expect(game).toHaveAttribute('data-room', 'inn');
  // Puts away what is said on coming in, which would hold the show back by itself. It comes with
  // the room's picture.
  await expect(page.locator('[data-message]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-message]')).toBeHidden();
  // Longer than it takes to fall due out of doors.
  await page.waitForTimeout(2000);
  expect((await show(page)).time).toBeNull();

  await page.locator('[data-way-out]').click();
  await running(page);
  await page.getByRole('button', { name: 'Skip' }).click();
  await card(page).getByRole('button', { name: 'Stay for the festival' }).click();
  await expect(replay(page)).toBeVisible();

  await page.keyboard.press('e');
  await expect(game).toHaveAttribute('data-room', 'inn');
  await expect(replay(page)).toBeHidden();
  await page.locator('[data-way-out]').click();
  await expect(replay(page)).toBeVisible();
});

test('gives townsfolk something new to say afterwards', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await comeBack(page, GAMES, { festival: true });
  const elder = town.spots.find((s) => s.key === 'elder')!;
  await walkTo(page, elder.x, elder.y);
  await page.locator('[data-prompt]').click();
  await expect(page.locator('[data-said]')).toContainText('few as bright as this one');
});

test('is in Japanese on the Japanese page', async ({ page }) => {
  await comeBack(page, GAMES);
  await page.goto('/ja/game/');
  await expect(caption(page)).toContainText('提灯祭りのはじまりです');
  await page.getByRole('button', { name: 'スキップ' }).click();
  await expect(page.getByRole('dialog', { name: '提灯祭り' })).toContainText('お祭りを楽しむ');
});
