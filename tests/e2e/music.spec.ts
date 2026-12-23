import { expect, test, type Locator, type Page } from '@playwright/test';
import town from '../../src/game/data/town.json' with { type: 'json' };
import { arrive, hero, openSettings, skipOpening } from './visit.ts';

const menu = (page: Page) => page.getByRole('dialog', { name: 'Settings' });
const slider = (page: Page, name: 'Music' | 'Effects') => menu(page).getByRole('slider', { name });
const sound = (page: Page) => page.evaluate(() => window.lanternTown!.sound());
const playing = (page: Page) => async () => (await sound(page)).music;

/** A press that does nothing in the town but let the browser make sound: a click on its name. */
const press = (page: Page) => page.getByRole('heading', { level: 1 }).click();

test('starts at the first press, and goes on being made', async ({ page }) => {
  await page.addInitScript(() => {
    const count = window as unknown as { notes: number };
    count.notes = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (this: OscillatorNode, when?: number) {
      count.notes++;
      start.call(this, when);
    };
  });
  const notes = () => page.evaluate(() => (window as unknown as { notes: number }).notes);

  // Not arrive(), which presses a key. A visitor who has been before has no opening in the way.
  const [x, y] = town.start;
  await page.addInitScript(
    (save) => localStorage.setItem('lantern-town', save),
    JSON.stringify({ version: 1, x, y, stamps: [] }),
  );
  await page.goto('/game/');
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
  expect((await sound(page)).music).toBe(false);
  await press(page);
  await expect.poll(playing(page)).toBe(true);
  // Not just the first few notes, which are handed over at once.
  const first = await notes();
  await expect.poll(notes).toBeGreaterThan(first + 12);
});

test('is turned down, or off, on its own slider or with all sound', async ({ page }) => {
  await arrive(page);
  await openSettings(page);
  await expect.poll(playing(page)).toBe(true);
  await expect(slider(page, 'Music')).toHaveValue('8');
  await expect(slider(page, 'Effects')).toHaveValue('8');

  await slider(page, 'Music').fill('0');
  await expect.poll(playing(page)).toBe(false);
  await slider(page, 'Music').fill('3');
  await expect.poll(playing(page)).toBe(true);
  await expect(slider(page, 'Music')).toHaveAttribute('aria-valuetext', '30%');
  await slider(page, 'Effects').fill('0');

  await menu(page).getByRole('button', { name: 'Off' }).click();
  await expect.poll(playing(page)).toBe(false);
  await menu(page).getByRole('button', { name: 'On' }).click();
  await expect.poll(playing(page)).toBe(true);

  // The next visit remembers both.
  await page.reload();
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
  expect((await sound(page)).levels).toEqual({ music: 3, effects: 0 });
  await openSettings(page);
  await expect(slider(page, 'Music')).toHaveValue('3');
  await expect(slider(page, 'Effects')).toHaveValue('0');
});

test('waits while the tab is hidden, or the window too narrow for the town', async ({ page }) => {
  await arrive(page);
  await press(page);
  await expect.poll(playing(page)).toBe(true);

  const hide = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await hide(true);
  await expect.poll(playing(page)).toBe(false);
  await hide(false);
  await expect.poll(playing(page)).toBe(true);

  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 500, height: 800 });
  await expect.poll(playing(page)).toBe(false);
  await page.setViewportSize(size);
  await expect.poll(playing(page)).toBe(true);
});

test('leaves the menu open when a drag from it ends outside', async ({ page }) => {
  await arrive(page);
  await openSettings(page);
  const drag = async (from: Locator) => {
    const box = (await from.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(200, box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();
    await expect(menu(page)).toBeVisible();
  };
  // A slider pulled all the way down, and a press that slides off a name.
  await drag(slider(page, 'Music'));
  await expect(slider(page, 'Music')).toHaveValue('0');
  await drag(menu(page).getByRole('heading'));
});

test('takes the arrow keys on a slider without walking', async ({ page }) => {
  await arrive(page);
  await openSettings(page);
  const before = await hero(page);
  await slider(page, 'Effects').focus();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(slider(page, 'Effects')).toHaveValue('6');
  expect(await hero(page)).toEqual(before);
});

test('has its sliders in Japanese on the Japanese page', async ({ page }) => {
  await page.goto('/ja/game/');
  await skipOpening(page);
  await page.getByRole('button', { name: '設定' }).click();
  const dialog = page.getByRole('dialog', { name: '設定' });
  await expect(dialog.getByRole('slider', { name: 'BGM' })).toBeVisible();
  await expect(dialog.getByRole('slider', { name: '効果音' })).toBeVisible();
});
