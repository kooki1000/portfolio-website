import { expect, test, type Page } from '@playwright/test';
import town from '../../src/game/data/town.json' with { type: 'json' };
import { hero, offer, walkTo } from './visit.ts';

const GAMES = ['merge', 'spark', 'koi', 'wish'];
/** The stall's lanterns once every course has been filled. */
const FED = { stall1: 3, stall2: 3, stall3: 3 };

/** A visitor who comes back holding these stamps, with the Big Guest fed unless told otherwise. */
async function comeBack(page: Page, stamps: string[], more: Record<string, unknown> = {}) {
  const [x, y] = town.start;
  const visit = { version: 1, x, y, stamps, best: FED, clock: 90, time: 'auto', ...more };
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

test('begins once the Big Guest is fed and the visitor is back in town', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Two courses filled already, and no stamp at all.
  await comeBack(page, [], { best: { stall2: 3, stall3: 3, stallGuide: 1 } });
  const guest = town.spots.find((s) => s.key === 'guest')!;
  await walkTo(page, guest.x, guest.y);
  await page.locator('[data-prompt]').click();
  await (await offer(page)).click();
  await page.locator('[data-card="secondSteamer"]').click();
  await page.locator('[data-place="secondSteamer"]').click();
  await page.locator('[data-stall-ring]').click();
  await page.evaluate(() => window.lanternTown!.stall.advance(60));
  await expect(page.locator('[data-game]')).toHaveAttribute('data-due', 'true');
  // Not while the game has the screen.
  await page.waitForTimeout(1500);
  expect((await show(page)).time).toBeNull();

  await expect(page.locator('[data-stall-festival]')).toHaveText('Start the festival');
  // The first time, an Enter goes to the show.
  await expect(page.locator('[data-stall-festival]')).toBeFocused();
  await page.locator('[data-stall-festival]').click();
  await running(page);
  await expect(caption(page)).toHaveText('Your guest is full! The lantern festival begins.');
  // With no other game played, there is only the opening and the finale.
  await page.evaluate(() => window.lanternTown!.festival.advance(3.2));
  await expect(caption(page)).toContainText('The whole town is out');
  await page.evaluate(() => window.lanternTown!.festival.advance(30));
  await expect(card(page)).toBeVisible();
  await expect(card(page).locator('.stamp')).toHaveCount(4);
  await expect(card(page).locator('.stamp.got')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('can be watched again by filling the stall once it has been had', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await comeBack(page, [], {
    best: { stall2: 3, stall3: 3, stallGuide: 1 },
    festival: true,
  });
  const guest = town.spots.find((s) => s.key === 'guest')!;
  await walkTo(page, guest.x, guest.y);
  await page.locator('[data-prompt]').click();
  await (await offer(page)).click();
  await page.locator('[data-card="secondSteamer"]').click();
  await page.locator('[data-place="secondSteamer"]').click();
  await page.locator('[data-stall-ring]').click();
  await page.evaluate(() => window.lanternTown!.stall.advance(60));
  await expect(page.locator('[data-stall-news]')).toContainText('full once more');
  // It does not begin by itself a second time.
  expect((await show(page)).time).toBeNull();

  // Seen already, so an Enter moves on to the next course rather than starting it again.
  await expect(page.locator('[data-stall-next]')).toBeFocused();
  await page.getByRole('button', { name: 'Watch the festival again' }).click();
  await running(page);
  await expect(page.locator('[data-game-ui="stall"]')).toBeHidden();
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(card(page)).toBeVisible();
});

test('adds the part of each game played, stamp or not', async ({ page }) => {
  await comeBack(page, ['koi'], { played: ['wish'] });
  await running(page);
  for (const line of ['wish takes flight', 'koi leap', 'The whole town is out']) {
    await page.evaluate(() => window.lanternTown!.festival.advance(3.2));
    await expect(caption(page)).toContainText(line);
  }
  await page.evaluate(() => window.lanternTown!.festival.advance(30));
  await expect(card(page).locator('.stamp.got')).toHaveCount(1);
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
