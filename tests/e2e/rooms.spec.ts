import { expect, test, type Page } from '@playwright/test';
import rooms from '../../src/game/data/rooms.json' with { type: 'json' };
import type { Room, RoomKey } from '../../src/game/data/rooms.ts';
import town from '../../src/game/data/town.json' with { type: 'json' };
import { arrive, hero, openSettings, walkTo } from './visit.ts';

const ROOMS = rooms.rooms as unknown as Record<RoomKey, Room>;
const PROMPTS: Record<string, string> = { Check: 'Check', Talk: 'Talk', Ring: 'Ring the bell' };

const message = (page: Page) => page.locator('[data-message]');
const said = (page: Page) => page.locator('[data-typed]');
const prompt = (page: Page) => page.locator('[data-prompt]');
const game = (page: Page) => page.locator('[data-game]');
const inRoom = (page: Page) => page.evaluate(() => window.lanternTown!.room());
const spot = (key: string) => town.spots.find((s) => s.key === key)!;
const thing = (room: RoomKey, key: string) => ROOMS[room].spots.find((s) => s.key === key)!;
const roomBehind = (door: string) =>
  (Object.keys(ROOMS) as RoomKey[]).find((key) => ROOMS[key].doors.some((d) => d.town === door))!;
const near = async (page: Page, { x, y }: { x: number; y: number }) => {
  const at = await hero(page);
  return Math.hypot(at.x - x, at.y - y);
};

/** Walk to a door in town, go in by it and put away what is said on coming in. */
async function goIn(page: Page, door: string) {
  const { x, y } = spot(door);
  await walkTo(page, x, y);
  await expect(prompt(page)).toHaveText('Go in ⏎');
  await page.keyboard.press('Enter');
  await expect(game(page)).toHaveAttribute('data-room', roomBehind(door));
  await expect(message(page)).toBeVisible();
  await page.keyboard.press('Escape');
}

/** Open the town with a visit already kept. */
async function returnWith(page: Page, stamps: string[], more: Record<string, unknown> = {}) {
  const [x, y] = town.start;
  await page.addInitScript(
    (save) => localStorage.setItem('lantern-town', save),
    JSON.stringify({ version: 1, x, y, stamps, ...more }),
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/game/');
  await expect(game(page)).toHaveAttribute('data-state', 'ready');
}

for (const door of town.spots.filter(({ verb }) => verb === 'Enter').map(({ key }) => key)) {
  test(`goes in by the ${door} door, uses everything by day and by night, and comes out`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const room = roomBehind(door);
    await arrive(page);
    await goIn(page, door);
    for (const [time, part, other] of [
      ['Day', 'Afternoon', 'Night'],
      ['Night', 'Night', 'Afternoon'],
    ]) {
      // Ask for the day or the night in the settings, from indoors.
      await openSettings(page);
      await page.getByRole('button', { name: time, exact: true }).click();
      await page.getByRole('button', { name: 'Close' }).click();
      await expect(page.locator('[data-part]')).toHaveText(part);
      for (const { key, x, y, verb, when } of ROOMS[room].spots) {
        if (verb === 'Out' || (when !== 'both' && when !== time.toLowerCase())) continue;
        const where = `${key} by ${time}`;
        await walkTo(page, x, y);
        await expect(prompt(page), where).toHaveText(`${PROMPTS[verb]} ⏎`);
        // The bell is rung twice: to the other time, and back.
        for (const turned of key === 'bell' ? [other, part] : [part]) {
          await page.keyboard.press('Enter');
          await expect(message(page), where).toBeVisible();
          await expect(page.locator('[data-part]'), where).toHaveText(turned);
          await page.keyboard.press('Escape');
          await expect(message(page), where).toBeHidden();
        }
        expect(await inRoom(page), where).toBe(room);
      }
    }
    // With nothing being said, Escape leaves.
    await page.keyboard.press('Escape');
    expect(await inRoom(page)).toBeNull();
    expect(await near(page, spot(door))).toBeLessThan(1);
    expect(errors).toEqual([]);
  });
}

test('takes a visitor who walks up into a door, and lets them walk down out of it', async ({
  page,
}) => {
  const door = spot('inn');
  await arrive(page);
  await walkTo(page, door.x, door.y + 30);
  await page.keyboard.down('ArrowUp');
  await expect.poll(() => inRoom(page)).toBe('inn');
  await page.keyboard.up('ArrowUp');
  await page.keyboard.press('Escape');
  await page.keyboard.down('ArrowDown');
  await expect.poll(() => inRoom(page)).toBeNull();
  // And they walk on down the street.
  await expect.poll(async () => (await hero(page)).y).toBeGreaterThan(door.y + 10);
  await page.keyboard.up('ArrowDown');
});

test('goes into the workshop by one door and out by the other', async ({ page }) => {
  await arrive(page);
  await goIn(page, 'workshopWest');
  const out = thing('workshop', 'out-workshopEast');
  await walkTo(page, out.x, out.y);
  await expect(prompt(page)).toHaveText('Go outside ⏎');
  await page.keyboard.down('ArrowDown');
  await expect.poll(() => inRoom(page)).toBeNull();
  await page.keyboard.up('ArrowDown');
  expect(Math.abs((await hero(page)).x - spot('workshopEast').x)).toBeLessThan(2);
});

test('goes in and out by clicking', async ({ page }) => {
  await arrive(page);
  const clickOn = async ([x, y, w, h]: number[]) => {
    const at = await page.evaluate(
      ([px, py]) => window.lanternTown!.onScreen(px, py),
      [x + w / 2, y + h / 2],
    );
    await page.mouse.click(at.x, at.y);
  };
  const door = spot('shop');
  await walkTo(page, door.x, door.y + 20);
  await clickOn(door.hit);
  await expect.poll(() => inRoom(page), { timeout: 10_000 }).toBe('shop');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Go outside' }).click();
  expect(await inRoom(page)).toBeNull();
  await expect(page.locator('[data-room-name]')).toBeHidden();
});

test('takes either answer to the shopkeeper', async ({ page }) => {
  await arrive(page);
  await goIn(page, 'shop');
  const keeper = thing('shop', 'keeper');
  await walkTo(page, keeper.x, keeper.y);
  await prompt(page).click();
  await expect(said(page)).toContainText('A hundred lanterns left');
  await page.getByRole('button', { name: 'Wait for dusk' }).click();
  await expect(said(page)).toContainText('You know your customers');
});

test('lights a face of the Great Lantern for each stamp', async ({ page }) => {
  await returnWith(page, ['wish', 'koi']);
  await goIn(page, 'temple');
  const lantern = thing('temple', 'lantern');
  await walkTo(page, lantern.x, lantern.y);
  await page.keyboard.press('Enter');
  await expect(said(page)).toContainText('Two of the Great Lantern’s four faces');
});

test('raises the Great Lantern once all four stamps are won', async ({ page }) => {
  // The festival has been had, so that it does not begin on the way to the door.
  await returnWith(page, ['merge', 'spark', 'koi', 'wish'], { festival: true });
  await goIn(page, 'temple');
  const lantern = thing('temple', 'lantern');
  await walkTo(page, lantern.x, lantern.y);
  await page.keyboard.press('Enter');
  await expect(said(page)).toContainText('the Great Lantern floats');
});

test('brings a visitor who left indoors back to that door', async ({ page }) => {
  await arrive(page);
  await goIn(page, 'farmhouse');
  const jar = thing('farmhouse', 'jar');
  await walkTo(page, jar.x, jar.y);
  await page.reload();
  await expect(game(page)).toHaveAttribute('data-state', 'ready');
  expect(await inRoom(page)).toBeNull();
  expect(await near(page, spot('farmhouse'))).toBeLessThan(2);
});

test('keeps the room still while the settings are open', async ({ page }) => {
  await arrive(page);
  await goIn(page, 'tea');
  await openSettings(page);
  const before = await hero(page);
  await page.keyboard.press('ArrowUp', { delay: 300 });
  expect(await hero(page)).toEqual(before);
  // Night can be asked for from indoors. Escape then puts the menu away, not the visitor out.
  await page.getByRole('button', { name: 'Night', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(await inRoom(page)).toBe('teahouse');
  // The room takes in the night on the first frame after the menu has gone.
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  const dozing = thing('teahouse', 'dozing');
  await walkTo(page, dozing.x, dozing.y);
  await page.keyboard.press('Enter');
  await expect(said(page)).toContainText('fast asleep');
});

test('leaves the room when the map is used to go somewhere', async ({ page }) => {
  await arrive(page);
  await goIn(page, 'inn');
  await page.keyboard.press('KeyM');
  const map = page.getByRole('dialog', { name: 'Town map' });
  await map.getByRole('button', { name: 'Greedy Koi' }).click();
  expect(await inRoom(page)).toBeNull();
  const [, , x, y] = town.places.find(([key]) => key === 'koi') as [string, string, number, number];
  expect(await near(page, { x, y })).toBeLessThan(1);
});

test('has the rooms in Japanese on the Japanese page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/ja/game/');
  await expect(game(page)).toHaveAttribute('data-state', 'ready');
  await page.keyboard.press('Escape');
  const door = spot('inn');
  await walkTo(page, door.x, door.y);
  await expect(prompt(page)).toHaveText('入る ⏎');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-room-name]')).toHaveText('宿屋');
  await expect(said(page)).toContainText('畳のいい香り');
  await expect(page.getByRole('button', { name: '外に出る' })).toBeVisible();
});
