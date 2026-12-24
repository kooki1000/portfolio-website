import { expect, test, type Page } from '@playwright/test';
import { KOI } from '../../src/game/data/koi.ts';
import { SOUNDS, type SoundName } from '../../src/game/data/sound.ts';
import town from '../../src/game/data/town.json' with { type: 'json' };
import { climb } from '../../src/game/logic/pitch.ts';
import { arrive, offer, openSettings, skipOpening, walkTo } from './visit.ts';

const menu = (page: Page) => page.getByRole('dialog', { name: 'Settings' });
const option = (page: Page, name: 'On' | 'Off') => menu(page).getByRole('button', { name });

/** What the page is found to have played. */
interface Ears {
  /** How many tones and hisses have been started. */
  heard: number;
  /** Each tone's shape and the pitches it goes through, as "triangle 330 294". */
  tones: string[];
  context?: AudioContext;
}

/**
 * Count the tones and hisses that are started, which is all that sound is made of. The music is
 * turned right down, to count the effects alone; music.spec.ts sees to it.
 */
async function listen(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('lantern-town-music', '0');
    const ears = window as unknown as Ears;
    ears.heard = 0;
    ears.tones = [];
    // A volume never reaches 40, so what is set from there up is the pitch of a tone.
    const pitches = new WeakMap<AudioParam, number[]>();
    for (const method of ['setValueAtTime', 'linearRampToValueAtTime'] as const) {
      const original = AudioParam.prototype[method];
      AudioParam.prototype[method] = function (value: number, when: number) {
        if (value >= 40) pitches.set(this, [...(pitches.get(this) ?? []), Math.round(value)]);
        return original.call(this, value, when);
      };
    }
    for (const node of [OscillatorNode, AudioBufferSourceNode]) {
      const start = node.prototype.start;
      node.prototype.start = function (this: AudioScheduledSourceNode, when?: number) {
        ears.heard++;
        if (this instanceof OscillatorNode) {
          ears.tones.push(`${this.type} ${pitches.get(this.frequency)?.join(' ')}`);
        }
        start.call(this, when);
      };
    }
    window.AudioContext = class extends AudioContext {
      constructor() {
        super();
        ears.context = this;
      }
    };
  });
}
const heard = (page: Page) => page.evaluate(() => (window as unknown as Ears).heard);
const tones = (page: Page) => page.evaluate(() => (window as unknown as Ears).tones);
/** Whether the browser has begun to make sound, which takes it a moment after the first press. */
const awake = (page: Page) =>
  expect
    .poll(() => page.evaluate(() => (window as unknown as Ears).context?.state))
    .toBe('running');

/** Wait until every tone of a sound has been heard, at the pitch the game gives it. */
async function hears(page: Page, name: SoundName, times = 1) {
  const wanted = SOUNDS[name].flatMap(({ wave, pitch }) =>
    wave === 'noise' ? [] : [`${wave} ${pitch.map(([, hz]) => Math.round(hz * times)).join(' ')}`],
  );
  await expect.poll(() => tones(page)).toEqual(expect.arrayContaining(wanted));
}

async function use(page: Page, key: string) {
  const spot = town.spots.find((s) => s.key === key)!;
  await walkTo(page, spot.x, spot.y);
  await page.locator('[data-prompt]').click();
}

test('is heard until it is switched off, and stays off', async ({ page }) => {
  await listen(page);
  await arrive(page);
  await use(page, 'chime0');
  await expect.poll(() => heard(page)).toBeGreaterThan(0);

  await openSettings(page);
  await expect(option(page, 'On')).toHaveAttribute('aria-pressed', 'true');
  await option(page, 'Off').click();
  await expect(option(page, 'Off')).toHaveAttribute('aria-pressed', 'true');
  await expect(option(page, 'On')).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('Escape');

  const before = await heard(page);
  await use(page, 'chime1');
  await expect(page.locator('[data-message]')).toBeVisible();
  expect(await heard(page)).toBe(before);

  // The next visit remembers, and so does one that has started over.
  await page.reload();
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
  await openSettings(page);
  await expect(option(page, 'Off')).toHaveAttribute('aria-pressed', 'true');
  await menu(page).getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: 'Start over' }).click();
  await skipOpening(page);
  await openSettings(page);
  await expect(option(page, 'Off')).toHaveAttribute('aria-pressed', 'true');
  expect(await heard(page)).toBe(0);
});

test('can be switched off and on again during a game', async ({ page }) => {
  await listen(page);
  await arrive(page);
  await use(page, 'merge');
  await page.getByRole('button', { name: 'Play', exact: true }).click();

  await openSettings(page);
  await option(page, 'Off').click();
  await page.keyboard.press('Escape');
  const quiet = await heard(page);
  await page.evaluate(() => window.lanternTown!.merge.drop(0));
  expect(await heard(page)).toBe(quiet);

  await openSettings(page);
  await option(page, 'On').click();
  // Switching it on is heard at once.
  await expect.poll(() => heard(page)).toBeGreaterThan(quiet);
  await page.keyboard.press('Escape');
  const before = await heard(page);
  await page.evaluate(() => {
    // The table takes a moment before the next lantern can be dropped.
    window.lanternTown!.merge.advance(2);
    window.lanternTown!.merge.drop(20);
  });
  await expect.poll(() => heard(page)).toBeGreaterThan(before);
});

/** Walk up to whoever runs a game and take the offer. */
async function play(page: Page, key: string) {
  await use(page, key);
  await (await offer(page)).click();
}

test('knocks while the merge table is close to spilling', async ({ page }) => {
  await listen(page);
  await arrive(page);
  await play(page, 'merge');
  await page.evaluate(() => {
    const merge = window.lanternTown!.merge;
    for (let i = 0; i < 300 && !merge.state().over; i++) {
      merge.give(i % 5);
      merge.drop(((i * 53) % 130) - 65);
      merge.advance(0.6);
    }
    merge.advance(3);
  });
  await hears(page, 'warn');
});

test('huffs as the turtle grows crosser, and cheers a round that reaches the goal', async ({
  page,
}) => {
  await listen(page);
  await arrive(page);
  await play(page, 'koi');
  const game = page.locator('[data-game-ui="koi"]');
  const press = async (name: 'Cast' | 'Bank it') => {
    await page.evaluate(() => window.lanternTown!.koi.rig(1));
    await game.getByRole('button', { name }).click();
    await page.evaluate(() => window.lanternTown!.koi.advance(2));
  };

  await press('Cast');
  await press('Cast');
  await hears(page, 'huff');
  for (let i = 2; i < KOI.goal; i++) await press('Cast');
  await press('Bank it');
  for (let bucket = 1; bucket < KOI.buckets; bucket++) {
    await press('Cast');
    await press('Bank it');
  }
  await hears(page, 'cheer');
});

test('ticks as a wish lantern is drawn back', async ({ page }) => {
  await listen(page);
  await arrive(page);
  await play(page, 'wish');
  await expect.poll(() => page.evaluate(() => window.lanternTown!.wish.state().left)).toBe(5);
  await awake(page);
  await page.mouse.move(720, 300);
  await page.mouse.down();
  // At a person's pace: a sound is not started again within a few hundredths of a second.
  for (let y = 310; y <= 600; y += 10) {
    await page.mouse.move(720, y);
    await page.waitForTimeout(20);
  }
  // One tick for each third of the longest pull, each two steps of the scale higher.
  for (const steps of [0, 2, 4]) await hears(page, 'stretch', climb('D4', steps));
  await page.mouse.up();
});

test('yawns after a last ring that fails, and plays the full tune for a full guest', async ({
  page,
}) => {
  await listen(page);
  await page.addInitScript(() => {
    const visit = { version: 1, x: 0, y: 0, stamps: [], best: { stallGuide: 1 }, clock: 0 };
    localStorage.setItem('lantern-town', JSON.stringify({ ...visit, time: 'auto' }));
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/game/');
  await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
  await play(page, 'guest');
  const ring = async () => {
    await page.locator('[data-stall-ring]').click();
    await page.evaluate(() => window.lanternTown!.stall.advance(60));
  };

  await ring();
  await hears(page, 'done');
  await ring();
  await ring();
  await hears(page, 'yawn');

  await page.locator('[data-stall-again]').click();
  await page.locator('[data-card="secondSteamer"]').click();
  await page.locator('[data-place="secondSteamer"]').click();
  await ring();
  await hears(page, 'grand');
});
