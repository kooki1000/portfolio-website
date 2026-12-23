import { expect, test } from '@playwright/test';
import { arrive, hero, redrawn, walkTo } from './visit.ts';

test('tells a visitor who walks out of town why they cannot', async ({ page }) => {
  await arrive(page);
  const message = page.locator('[data-message]');
  // Near the end of the south road.
  await walkTo(page, 576, 680);
  await page.keyboard.down('ArrowDown');
  await expect(page.locator('[data-said]')).toContainText('your shadow stays put');
  await page.keyboard.up('ArrowDown');
  // Walking back ends the talk.
  await page.keyboard.down('ArrowUp');
  await expect(message).toBeHidden();
  await expect.poll(async () => (await hero(page)).y).toBeLessThan(680);
  await page.keyboard.up('ArrowUp');
});

test('says it to a click past the edge too', async ({ page }) => {
  await arrive(page);
  await walkTo(page, 576, 660);
  await redrawn(page);
  const past = await page.evaluate(() => window.lanternTown!.onScreen(576, 728));
  await page.mouse.click(past.x, past.y);
  await expect(page.locator('[data-said]')).toContainText('your shadow stays put');
});
