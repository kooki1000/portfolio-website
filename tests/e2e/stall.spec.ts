import { expect, test, type Page } from '@playwright/test';
import town from '../../src/game/data/town.json' with { type: 'json' };
import { offer, walkTo } from './visit.ts';

const guest = town.spots.find((s) => s.key === 'guest')!;
const windows = (page: Page) => page.locator('[data-game-ui="stall"]');
const news = (page: Page) => page.locator('[data-stall-news]');
const guide = (page: Page) => page.locator('[data-stall-guide]');
const card = (page: Page, key: string) => page.locator(`[data-card="${key}"]`);
const place = (page: Page, key: string) => page.locator(`[data-place="${key}"]`);
const ring = (page: Page) => page.locator('[data-stall-ring]');
const state = (page: Page) => page.evaluate(() => window.lanternTown!.stall.state());
const advance = (page: Page, seconds: number) =>
  page.evaluate((by) => window.lanternTown!.stall.advance(by), seconds);

/** Come back to town beside the Big Guest and take up the offer to help. */
async function play(
  page: Page,
  best: Record<string, number> = {},
  path = '/game/',
  festival = false,
) {
  const [x, y] = [guest.x, guest.y];
  const visit = { version: 1, x, y, stamps: [], best, clock: 0, time: 'auto', festival };
  // Only once, so that a reload keeps what the game has saved since.
  await page.addInitScript((text) => {
    if (sessionStorage.getItem('seeded')) return;
    localStorage.setItem('lantern-town', text);
    sessionStorage.setItem('seeded', 'yes');
  }, JSON.stringify(visit));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(path);
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
  await enter(page, path.startsWith('/ja/') ? '遊ぶ' : 'Play');
}

/** Walk up to the Big Guest and take up the offer. */
async function enter(page: Page, name?: string) {
  await walkTo(page, guest.x, guest.y);
  await page.locator('[data-prompt]').click();
  await (await offer(page, name)).click();
  await expect(windows(page)).toBeVisible();
}

test('guides the first round one thing at a time, and only once', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await play(page);

  await expect(guide(page)).toContainText('from the cook to the steamer');
  // Only what the guide points at can be used.
  await expect(ring(page)).toBeDisabled();
  await page.locator('[data-stall-onward]').click();
  await expect(guide(page)).toContainText('pile up');
  await advance(page, 10);
  await page.locator('[data-stall-onward]').click();
  await expect(guide(page)).toContainText('Click this card');
  // The practice run has cost no ring.
  expect((await state(page)).rings).toBe(3);
  await card(page, 'secondSteamer').click();
  await expect(guide(page)).toContainText('glowing spot');
  await place(page, 'secondSteamer').click();
  await expect(guide(page)).toContainText('Ring the bell');
  await ring(page).click();
  await expect(guide(page)).toBeHidden();
  await advance(page, 60);
  await expect(news(page)).toContainText('Course filled');
  await expect(windows(page).locator('[data-stall-lanterns]')).toHaveText('3 / 9');

  // The lanterns are kept, and the next visit starts at the next course, without the guide.
  await page.reload();
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
  await enter(page);
  await expect(windows(page).locator('[data-stall-course]')).toHaveText('Course 2 of 3');
  await expect(guide(page)).toBeHidden();
  expect(errors).toEqual([]);
});

test('lets the guide be skipped, for good', async ({ page }) => {
  await play(page);
  await page.locator('[data-stall-skip]').click();
  await expect(guide(page)).toBeHidden();
  await expect(card(page, 'secondSteamer')).toBeEnabled();
  await page.keyboard.press('Escape');
  await expect(windows(page)).toBeHidden();
  await enter(page);
  await expect(guide(page)).toBeHidden();
});

test('takes a ring for a run that leaves the guest hungry, and keeps the cards in', async ({
  page,
}) => {
  // The second course, where more than one change is on offer.
  await play(page, { stall1: 3, stallGuide: 1 });
  await card(page, 'secondCook').click();
  await place(page, 'secondCook').click();
  await ring(page).click();
  await advance(page, 60);
  await expect(news(page)).toContainText('Still hungry');
  expect((await state(page)).rings).toBe(2);
});

test('lets every course be played again once all nine lanterns are won', async ({ page }) => {
  await play(page, { stall1: 3, stall2: 3, stall3: 3, stallGuide: 1 }, '/game/', true);
  const course = windows(page).locator('[data-stall-course]');
  const next = page.locator('[data-stall-next]');
  const again = page.locator('[data-stall-again]');
  const fill = async (...cards: string[]) => {
    for (const key of cards) {
      await card(page, key).click();
      await place(page, key).click();
    }
    await ring(page).click();
    await advance(page, 60);
    await expect(news(page)).toContainText('Course filled');
  };

  await fill('secondSteamer');
  // All three buttons stay inside the screen.
  const { width } = page.viewportSize()!;
  const box = (await windows(page).locator('.line').boundingBox())!;
  expect(box.x >= 0 && box.x + box.width <= width).toBe(true);
  await expect(again).toBeVisible();
  // The festival has been seen, so Enter goes on to the next course.
  await expect(next).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(course).toHaveText('Course 2 of 3');
  await fill('bigSteamer', 'tray');
  await expect(next).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(course).toHaveText('Course 3 of 3');
});

test('keeps its windows off each other and inside the screen', async ({ page }) => {
  await play(page, { stallGuide: 1 });
  const { width, height } = page.viewportSize()!;
  const boxes = await Promise.all(
    ['.score', '.line'].map(async (name) => (await windows(page).locator(name).boundingBox())!),
  );
  for (const { x, y, width: w, height: h } of boxes) {
    expect(x >= 0 && y >= 0 && x + w <= width && y + h <= height).toBe(true);
  }
  const [score, line] = boxes;
  expect(score.y + score.height <= line.y || score.x + score.width <= line.x).toBe(true);
  // Every place in the picture is clear of both windows.
  await card(page, 'secondSteamer').click();
  const spot = (await place(page, 'secondSteamer').boundingBox())!;
  expect(spot.x >= score.x + score.width).toBe(true);
  expect(spot.y + spot.height <= line.y).toBe(true);
});

test('is in Japanese on the Japanese page', async ({ page }) => {
  await play(page, {}, '/ja/game/');
  await expect(guide(page)).toContainText('料理人からせいろへ');
  await page.locator('[data-stall-skip]').click();
  await expect(windows(page).getByRole('heading', { name: '餃子の屋台' })).toBeVisible();
  await expect(windows(page).locator('[data-stall-course]')).toHaveText('ステージ1／3');
});
