import { expect, test } from '@playwright/test';

const PAGES = [
  { path: '/', game: '/game/', menu: 'Game', button: 'Play the game', note: 'Made for a laptop' },
  { path: '/ja/', game: '/ja/game/', menu: 'ゲーム', button: 'ゲームで遊ぶ', note: 'パソコン向け' },
];

for (const { path, game, menu, button, note } of PAGES) {
  test(`links to the game from ${path}, at every size`, async ({ page }) => {
    await page.goto(path);
    await page.getByRole('link', { name: menu, exact: true }).click();
    await expect(page).toHaveURL(game);

    // A smaller window has a button under the text in place of the menu.
    await page.setViewportSize({ width: 1000, height: 700 });
    await page.goto(path);
    await expect(page.getByRole('link', { name: button })).toBeVisible();
    await expect(page.getByText(note)).toBeHidden();

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByText(note)).toBeVisible();
    await page.getByRole('link', { name: button }).click();
    await expect(page).toHaveURL(game);
  });
}
