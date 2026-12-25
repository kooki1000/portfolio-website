import { expect, test, type Page } from '@playwright/test';
import town from '../../src/game/data/town.json' with { type: 'json' };
import { gameAt, isBuilt } from '../../src/game/logic/script.ts';
import { arrive, hero, openSettings, skipOpening, walkTo } from './visit.ts';

const message = (page: Page) => page.locator('[data-message]');
const said = (page: Page) => page.locator('[data-typed]');
const prompt = (page: Page) => page.locator('[data-prompt]');
const spot = (key: string) => town.spots.find((s) => s.key === key)!;

test('welcomes a first visit, and remembers where the visitor was', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/game/');
  await skipOpening(page);
  await expect(said(page)).toContainText('The Big Guest is waiting');
  await page.keyboard.press('Enter');
  await expect(said(page)).toContainText('stamp');
  await page.keyboard.press('Space');
  await expect(said(page)).toContainText('arrow keys');
  await message(page).click();
  await expect(message(page)).toBeHidden();
  await expect(page.getByRole('img', { name: '0 of 4 stamps' })).toBeVisible();

  await walkTo(page, spot('sign').x, spot('sign').y);
  // The position is kept when the walk ends, which the next frame notices.
  await expect(prompt(page)).toBeVisible();
  const before = await hero(page);
  await page.reload();
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
  await expect(message(page)).toBeHidden();
  const after = await hero(page);
  expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeLessThan(2);
});

test('welcomes a visitor again who left during the welcome', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/game/');
  await skipOpening(page);
  await expect(said(page)).toContainText('The Big Guest is waiting');
  await page.reload();
  await expect(said(page)).toContainText('The Big Guest is waiting');
  // The opening has been seen, so only the welcome comes again.
  await expect(page.locator('[data-opening]')).toBeHidden();
});

test('carries on with what is being said when the language changes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/game/');
  await skipOpening(page);
  await page.keyboard.press('Enter');
  await expect(said(page)).toContainText('stamp');
  await openSettings(page);
  await page.getByRole('link', { name: '日本語' }).click();
  // The second line of the welcome still, and not the first again.
  await expect(said(page)).toContainText('スタンプ');
});

test('has something to say at every person and thing', async ({ page }) => {
  await arrive(page);
  for (const { key, x, y, verb } of town.spots) {
    await page.keyboard.press('Escape');
    await walkTo(page, x, y);
    // A door is gone through, not talked to. rooms.spec.ts goes through them all.
    if (verb === 'Enter') {
      await expect(prompt(page), key).toHaveText('Go in ⏎');
      continue;
    }
    // Only the games that are built are offered.
    const talk = isBuilt(gameAt(key)) ? 'Play ⏎' : 'Talk ⏎';
    await expect(prompt(page), key).toHaveText(verb === 'Check' ? 'Check ⏎' : talk);
    await page.keyboard.press('Enter');
    await expect(message(page), key).toBeVisible();
    await expect(said(page), key).not.toBeEmpty();
  }
});

test('walks up to a clicked person and talks', async ({ page }) => {
  await arrive(page);
  const [x, y, w, h] = spot('elder').hit;
  const at = await page.evaluate(
    ([px, py]) => window.lanternTown!.onScreen(px, py),
    [x + w / 2, y + h / 2],
  );
  await page.mouse.click(at.x, at.y);
  // While the Big Guest is hungry, that is what the elder speaks of first.
  await expect(said(page)).toContainText('brings luck', { timeout: 10_000 });
  // A click reads on while there is more.
  await page.mouse.click(720, 300);
  await expect(said(page)).toContainText('Two old lanterns');
  await page.mouse.click(720, 300);
  await expect(said(page)).toContainText('One rests low');
});

test('lets the visitor pick a side over dumplings', async ({ page }) => {
  await arrive(page);
  await walkTo(page, spot('steamed').x, spot('steamed').y);
  await prompt(page).click();
  // Uncle speaks of the Big Guest first.
  await page.keyboard.press('Enter');
  const steamed = page.getByRole('button', { name: 'Steamed' });
  const fried = page.getByRole('button', { name: 'Fried' });
  await expect(steamed).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(fried).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(said(page)).toContainText('Uncle: “See?');
  await expect(fried).toBeHidden();
});

test('ends a talk when the visitor walks off', async ({ page }) => {
  await arrive(page);
  await walkTo(page, spot('sign').x, spot('sign').y);
  await page.keyboard.press('KeyE');
  await expect(message(page)).toBeVisible();
  const before = await hero(page);
  await page.keyboard.down('ArrowDown');
  await expect(message(page)).toBeHidden();
  await expect.poll(async () => (await hero(page)).y).toBeGreaterThan(before.y + 5);
  await page.keyboard.up('ArrowDown');
});

test('shows a card instead of the town on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/game/');
  const card = page.getByRole('heading', { name: 'Lantern Town is made for a laptop.' });
  await expect(card).toBeVisible();
  await expect(page.locator('[data-canvas] canvas')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'About me' })).toBeVisible();
  // The town starts once the window is wide enough.
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
  await expect(card).toBeHidden();
});

test('puts the map away when the window turns narrow', async ({ page }) => {
  await arrive(page);
  await page.keyboard.press('KeyM');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByRole('link', { name: 'About me' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('keeps the answers clear of the menu in a short window', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 440 });
  await arrive(page);
  await walkTo(page, spot('steamed').x, spot('steamed').y);
  await prompt(page).click();
  await page.keyboard.press('Enter');
  const choice = (await page.locator('[data-choice]').boundingBox())!;
  const menu = (await page.getByRole('navigation').boundingBox())!;
  expect(choice.y).toBeGreaterThanOrEqual(menu.y + menu.height);
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('button', { name: 'Fried' })).toBeFocused();
});

test('keeps the Japanese name of the town on one line', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 700 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/ja/game/');
  // The opening's first caption names the town.
  const caption = page.locator('[data-scene-caption]');
  await expect(caption).toContainText('支度');
  const lines = await caption.evaluate((element) => {
    // The name stands in the caption's first run of text.
    const node = document.createTreeWalker(element, NodeFilter.SHOW_TEXT).nextNode()!;
    const text = node.textContent!;
    const range = document.createRange();
    const tops = new Set<number>();
    for (let i = text.indexOf('「'); i <= text.indexOf('」'); i++) {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      tops.add(Math.round(range.getClientRects()[0].top));
    }
    return tops.size;
  });
  expect(lines).toBe(1);
});

test('starts over only when asked twice', async ({ page }) => {
  await arrive(page);
  await walkTo(page, spot('sign').x, spot('sign').y);
  await openSettings(page);
  await page.getByRole('button', { name: 'Start over' }).click();
  await expect(said(page)).toContainText('Start over?');
  await expect(page.getByRole('button', { name: 'Keep going' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(message(page)).toBeHidden();

  await openSettings(page);
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.locator('[data-choice]').getByRole('button', { name: 'Start over' }).click();
  // As a first visit, the opening and all.
  await skipOpening(page);
  await expect(said(page)).toContainText('The Big Guest is waiting');
});
