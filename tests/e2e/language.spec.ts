/* Changing the game's language where it is, without a new page. */
import { expect, test, type Page } from '@playwright/test';
import { KOI } from '../../src/game/data/koi.ts';
import { WISH } from '../../src/game/data/wish.ts';
import town from '../../src/game/data/town.json' with { type: 'json' };
import { arrive, offer, openSettings, redrawn, skipOpening, walkTo } from './visit.ts';

const spot = (key: string) => town.spots.find((s) => s.key === key)!;
const game = (page: Page) => page.locator('[data-game]');
const said = (page: Page) => page.locator('[data-typed]');
const ready = (page: Page) => expect(game(page)).toHaveAttribute('data-state', 'ready');

type Lang = 'en' | 'ja';
const NAMES: Record<Lang, string> = { en: 'EN', ja: '日本語' };
const PATHS: Record<Lang, string> = { en: '/game/', ja: '/ja/game/' };

async function switched(page: Page, lang: Lang) {
  await expect(page.locator('html')).toHaveAttribute('lang', lang);
  await expect(page).toHaveURL(PATHS[lang]);
}

/** Change the language from the settings, and close them again. */
async function change(page: Page, lang: Lang) {
  await openSettings(page);
  await page.locator('[data-settings]').getByRole('link', { name: NAMES[lang] }).click();
  await switched(page, lang);
  await page.locator('[data-settings] [data-close]').click();
}

/** Marks this page, so that a test can tell whether it was ever replaced by another. */
const mark = (page: Page) => page.evaluate(() => Object.assign(window, { stayed: true }));
const stayed = (page: Page) => page.evaluate(() => 'stayed' in window);

/** All the game has written, shown or not, leaving out where things are on the screen. */
const written = (page: Page) =>
  page.evaluate(() => {
    const copy = document.querySelector('[data-game]')!.cloneNode(true) as HTMLElement;
    for (const extra of copy.querySelectorAll('script, noscript')) extra.remove();
    // What these held last is left in them while they are out of sight, to be written over.
    for (const [shown, text] of [
      ['[data-message]', '[data-typed]'],
      ['[data-hint]', '[data-hint-text]'],
      ['[data-prompt]', '[data-prompt]'],
      ['[data-spark-earned]', '[data-spark-earned]'],
    ]) {
      if (copy.querySelector<HTMLElement>(shown)!.hidden)
        copy.querySelector(text)!.textContent = '';
    }
    for (const element of [copy, ...copy.querySelectorAll('*')]) {
      element.removeAttribute('style');
      // In one order, however they were set.
      const attributes = [...element.attributes].map(({ name, value }) => [name, value]).sort();
      for (const [name] of attributes) element.removeAttribute(name);
      for (const [name, value] of attributes) element.setAttribute(name, value);
    }
    return {
      title: document.title,
      lang: document.documentElement.lang,
      description: document.querySelector('meta[name="description"]')!.getAttribute('content'),
      // Zero-width spaces are where a line may break. The build writes them another way. One tag to
      // a line, so that a difference is easy to find.
      body: copy.innerHTML
        .replace(/\u200b|<wbr>/g, '')
        .replace(/\s+/g, ' ')
        .split(/(?=<)/),
    };
  });

/** Walk up to the keeper of a game and take up the offer to play. */
async function play(page: Page, key: string) {
  await walkTo(page, spot(key).x, spot(key).y);
  await page.locator('[data-prompt]').click();
  await page.locator('[data-choice] button').first().click();
  await expect(game(page)).toHaveAttribute('data-playing', key);
}

/** Ways to a state of the game, in whichever language the page is in. */
const STATES: Record<string, (page: Page, path: string) => Promise<void>> = {
  async 'the town'(page, path) {
    await page.goto(path);
    await skipOpening(page);
    await page.keyboard.press('Escape');
  },
  async 'a question'(page, path) {
    await STATES['the town'](page, path);
    await walkTo(page, spot('koi').x, spot('koi').y);
    await page.locator('[data-prompt]').click();
    await expect(page.locator('[data-choice] button')).toHaveCount(2);
  },
  async 'a room'(page, path) {
    await STATES['the town'](page, path);
    await walkTo(page, spot('temple').x, spot('temple').y);
    await page.keyboard.press('Enter');
    await expect(game(page)).toHaveAttribute('data-room', 'temple');
    await expect(page.locator('[data-message]')).toBeVisible();
  },
  async 'a round of fishing'(page, path) {
    await STATES['a question'](page, path);
    await page.locator('[data-choice] button').first().click();
    await expect(page.locator('[data-koi-cast]')).toHaveAttribute('aria-disabled', 'false');
    await page.evaluate(() => window.lanternTown!.koi.rig(1));
    await page.locator('[data-koi-cast]').click();
    await page.evaluate(() => window.lanternTown!.koi.advance(2));
  },
  async 'the end of a round of fishing'(page, path) {
    await STATES['the town'](page, path);
    await play(page, 'koi');
    await expect(page.locator('[data-koi-cast]')).toHaveAttribute('aria-disabled', 'false');
    for (let bucket = 0; bucket < KOI.buckets; bucket++) {
      await page.evaluate(() => window.lanternTown!.koi.rig(1));
      await page.locator('[data-koi-cast]').click();
      await page.evaluate(() => window.lanternTown!.koi.advance(2));
      await page.locator('[data-koi-bank]').click();
      await page.evaluate(() => window.lanternTown!.koi.advance(2));
    }
    await expect(page.locator('[data-koi-over]')).toBeVisible();
  },
  async 'the end of a round of fireworks'(page, path) {
    await STATES['the town'](page, path);
    await play(page, 'spark');
    await page.evaluate(() => {
      window.lanternTown!.spark.restart(1);
      window.lanternTown!.spark.strike(4, 4);
      window.lanternTown!.spark.advance(60);
    });
    await expect(page.locator('[data-spark-over]')).toBeVisible();
  },
  async 'the end of a round of wishes'(page, path) {
    await STATES['the town'](page, path);
    await play(page, 'wish');
    // The sky is up once the count of lanterns has been written.
    await expect(page.locator('[data-wish-left]')).toHaveText(String(WISH.lanterns));
    await page.evaluate((lanterns) => {
      const { wish } = window.lanternTown!;
      wish.reset(1);
      for (let lantern = 0; lantern < lanterns; lantern++) {
        wish.release(0, 60);
        wish.advance(30);
      }
    }, WISH.lanterns);
    await expect(page.locator('[data-wish-over]')).toBeVisible();
  },
  async 'the dumpling stall'(page, path) {
    await STATES['the town'](page, path);
    await walkTo(page, spot('guest').x, spot('guest').y);
    await page.locator('[data-prompt]').click();
    await (await offer(page, path === PATHS.ja ? '遊ぶ' : 'Play')).click();
    await expect(page.locator('[data-stall-guide]')).toBeVisible();
  },
};

for (const [name, reach] of Object.entries(STATES)) {
  test(`after a change of language, ${name} reads as on the Japanese page`, async ({
    page,
    browser,
    baseURL,
    viewport,
    deviceScaleFactor,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await reach(page, PATHS.en);
    await mark(page);
    await change(page, 'ja');
    expect(await stayed(page)).toBe(true);

    const other = await browser.newContext({ baseURL, viewport, deviceScaleFactor });
    const fresh = await other.newPage();
    await fresh.emulateMedia({ reducedMotion: 'reduce' });
    await reach(fresh, PATHS.ja);
    // The same visit to the settings, so that both pages have been through the same.
    await openSettings(fresh);
    await fresh.locator('[data-settings] [data-close]').click();

    await redrawn(page);
    await redrawn(fresh);
    await expect.poll(() => written(page)).toEqual(await written(fresh));
    await other.close();
  });
}

test('keeps the music, a round of a game and the room as they were, both ways', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const counted = window as unknown as { contexts: number };
    counted.contexts = 0;
    window.AudioContext = class extends AudioContext {
      constructor() {
        super();
        counted.contexts++;
      }
    };
  });
  const contexts = () => page.evaluate(() => (window as unknown as { contexts: number }).contexts);
  const music = () => page.evaluate(() => window.lanternTown!.sound().music);
  const koi = () => page.evaluate(() => window.lanternTown!.koi.state());

  await arrive(page);
  await mark(page);
  await walkTo(page, spot('koi').x, spot('koi').y);
  await page.locator('[data-prompt]').click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('[data-koi-cast]')).toHaveAttribute('aria-disabled', 'false');
  await page.evaluate(() => window.lanternTown!.koi.rig(1));
  await page.locator('[data-koi-cast]').click();
  await page.evaluate(() => window.lanternTown!.koi.advance(2));
  await page.locator('[data-koi-bank]').click();
  await page.evaluate(() => window.lanternTown!.koi.advance(2));
  await expect.poll(music).toBe(true);
  const round = await koi();
  expect(round.banked).toBe(1);

  const banked = page.locator('[data-koi-banked]');
  for (const [lang, title] of [
    ['ja', '欲ばり鯉'],
    ['en', 'Greedy Koi'],
  ] as const) {
    await change(page, lang);
    await expect(page.locator('#koi-title')).toHaveText(title);
    await expect(game(page)).toHaveAttribute('data-playing', 'koi');
    expect(await koi()).toEqual(round);
    await expect(banked).toHaveText(`1 / ${KOI.goal}`);
    expect(await music()).toBe(true);
  }
  await page.keyboard.press('Escape');

  await walkTo(page, spot('temple').x, spot('temple').y);
  await page.keyboard.press('Enter');
  await expect(game(page)).toHaveAttribute('data-room', 'temple');
  await expect(said(page)).toBeVisible();
  const line = await said(page).textContent();
  await change(page, 'ja');
  await expect(game(page)).toHaveAttribute('data-room', 'temple');
  await expect(page.locator('[data-room-name]')).not.toHaveText('Temple hall');
  await expect(said(page)).not.toHaveText(line!);
  await change(page, 'en');
  await expect(said(page)).toHaveText(line!);

  expect(await contexts()).toBe(1);
  expect(await stayed(page)).toBe(true);
});

test('writes the festival card again when the reader goes back a language', async ({ page }) => {
  const [x, y] = town.start;
  const best = { stall1: 3, stall2: 3, stall3: 3 };
  await page.addInitScript(
    (save) => localStorage.setItem('lantern-town', save),
    JSON.stringify({ version: 1, x, y, stamps: [], best }),
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/game/');
  await ready(page);
  await change(page, 'ja');
  await expect(game(page)).toHaveAttribute('data-festival', 'on');
  await page.evaluate(() => window.lanternTown!.festival.advance(120));
  const card = page.locator('[data-festival-card]');
  await expect(card.locator('[data-found]')).toContainText('ひみつ');
  await page.goBack();
  await switched(page, 'en');
  await expect(card.locator('[data-found]')).toHaveText('Seven secrets are still hiding in town.');
  await expect(card.getByRole('heading')).toHaveText('The lantern festival');
});

test('keeps the opening at its scene, both ways', async ({ page }) => {
  await page.goto('/game/');
  await ready(page);
  await mark(page);
  const count = page.locator('[data-scene-count]');
  const caption = page.locator('[data-scene-caption]');
  const opening = page.locator('[data-opening]');
  await page.waitForTimeout(400);
  await page.locator('[data-scene-foot]').click();
  await expect(count).toHaveText('2 / 5');
  await opening.getByRole('link', { name: '日本語' }).click();
  await switched(page, 'ja');
  await expect(count).toHaveText('2 / 5');
  await expect(caption).toContainText('揺れ');
  // Nothing is left focused, so Enter goes on with the opening.
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter');
  await expect(count).toHaveText('3 / 5');
  await opening.getByRole('link', { name: 'EN' }).click();
  await switched(page, 'en');
  await expect(count).toHaveText('3 / 5');
  await expect(caption).toContainText('very big guest');
  expect(await stayed(page)).toBe(true);
});

test('follows the address back and forward, and on reloading', async ({ page }) => {
  await arrive(page);
  await mark(page);
  await change(page, 'ja');
  await page.goBack();
  await switched(page, 'en');
  await expect(page.locator('[data-part]')).toHaveText('Afternoon');
  await page.goForward();
  await switched(page, 'ja');
  await expect(page.locator('[data-part]')).toHaveText('昼下がり');
  expect(await stayed(page)).toBe(true);
  await page.reload();
  await ready(page);
  await switched(page, 'ja');
});

test('follows the link if the other language cannot be taken up in place', async ({ page }) => {
  await arrive(page);
  await mark(page);
  await page.route('**/ja/game/', (route) =>
    route.request().resourceType() === 'fetch' ? route.abort() : route.continue(),
  );
  await openSettings(page);
  await page.getByRole('link', { name: '日本語' }).click();
  await switched(page, 'ja');
  await ready(page);
  expect(await stayed(page)).toBe(false);
});
