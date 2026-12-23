import { expect, test, type Page } from '@playwright/test';
import town from '../../src/game/data/town.json' with { type: 'json' };
import { arrive, hero, openSettings, skipOpening, walkTo } from './visit.ts';

const menu = (page: Page) => page.getByRole('dialog', { name: 'Settings' });

test('keeps the town still while the settings are open, and closes them three ways', async ({
  page,
}) => {
  await arrive(page);
  await expect(menu(page)).toBeHidden();
  await openSettings(page);
  await expect(menu(page)).toBeVisible();
  await expect(menu(page).getByRole('link', { name: '日本語' })).toBeVisible();

  const before = await hero(page);
  await page.keyboard.press('ArrowLeft', { delay: 300 });
  expect(await hero(page)).toEqual(before);

  await page.keyboard.press('Escape');
  await expect(menu(page)).toBeHidden();
  // Nothing is left focused to take the next Enter.
  await expect(page.locator('[data-open-settings]')).not.toBeFocused();
  await page.keyboard.press('Enter');
  await expect(menu(page)).toBeHidden();

  await openSettings(page);
  await menu(page).getByRole('button', { name: 'Close' }).click();
  await expect(menu(page)).toBeHidden();

  await openSettings(page);
  await page.mouse.click(200, 400);
  await expect(menu(page)).toBeHidden();
  // That click only put the menu away.
  expect(await hero(page)).toEqual(before);
});

test('offers only the language during a game, which waits meanwhile', async ({ page }) => {
  const monk = town.spots.find((s) => s.key === 'merge')!;
  await arrive(page);
  await walkTo(page, monk.x, monk.y);
  await page.locator('[data-prompt]').click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();

  // In a narrow window a game has its own commands at the edge, which would show around the menu.
  await page.setViewportSize({ width: 760, height: 600 });
  const commands = page.getByRole('navigation');
  await expect(commands).toBeVisible();
  await openSettings(page);
  await expect(menu(page).getByRole('link', { name: '日本語' })).toBeVisible();
  await expect(menu(page).getByRole('button', { name: 'Night' })).toBeHidden();
  await expect(menu(page).getByRole('button', { name: 'Start over' })).toBeHidden();
  await expect(commands).toBeHidden();

  // Escape puts the menu away first, and only then leaves the game.
  await page.keyboard.press('Escape');
  await expect(menu(page)).toBeHidden();
  await expect(commands).toBeVisible();
  await expect(page.locator('[data-game]')).toHaveAttribute('data-playing', 'merge');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-game]')).not.toHaveAttribute('data-playing');
});

test('opens on what is chosen', async ({ page }) => {
  await arrive(page);
  await openSettings(page);
  await menu(page).getByRole('button', { name: 'Night' }).click();
  await page.keyboard.press('Escape');
  await openSettings(page);
  await expect(menu(page).getByRole('button', { name: 'Night' })).toBeFocused();
});

test('hands an unmade choice back when it closes', async ({ page }) => {
  const monk = town.spots.find((s) => s.key === 'merge')!;
  await arrive(page);
  await walkTo(page, monk.x, monk.y);
  await page.locator('[data-prompt]').click();
  const play = page.getByRole('button', { name: 'Play', exact: true });
  await expect(play).toBeFocused();

  await openSettings(page);
  await page.keyboard.press('Escape');
  await expect(play).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-game]')).toHaveAttribute('data-playing', 'merge');
});

test('is in Japanese on the Japanese page', async ({ page }) => {
  await page.goto('/ja/game/');
  await skipOpening(page);
  await page.getByRole('button', { name: '設定' }).click();
  await expect(page.getByRole('dialog', { name: '設定' })).toContainText('時間帯');
});
