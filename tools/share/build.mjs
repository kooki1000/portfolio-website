// Draws the pictures shown where a link to the site is shared, from the built site itself, so that
// they use its own art, windows and font. Run with "npm run build:share" after changing any of
// those or the words on them, and commit the result. The pictures are written to public/share/.
/* global document -- what is passed to evaluate runs in the page. */
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { build, preview } from 'astro';
import { phrases } from '../../src/lib/phrases.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));
const out = new URL('../../public/share/', import.meta.url);
// The size that sharing cards are drawn at.
const [width, height] = [1200, 630];

// The information page: the header window alone, beside the temple and the hero. The page is drawn
// a little taller than the picture, which is the least height of the wide layout.
const infoStyle = `
  .side-menu, .section-window, [data-window], .top-row, .quick-nav,
  .column > :not(.card), .card .buttons, .card .seeking { display: none !important; }
  .column { position: fixed !important; inset: 0 auto 10px 56px !important; width: 600px !important;
    margin: 0 !important; padding: 0 !important; display: flex !important; flex-direction: column !important;
    justify-content: center !important; }
  .card { padding: 40px 44px !important; gap: 24px !important; }
  .card h1 { font-size: 64px !important; }
  .card .name-alt { font-size: 32px !important; }
  .card .lead { font-size: 32px !important; }
  .card .portrait { width: 96px !important; height: 150px !important; }
`;

// The game: the town at night, with its name and what it is. Nothing of the owner's is named, as
// nowhere in the game.
const gameStyle = `
  [data-game] > :not([data-canvas]) { visibility: hidden !important; }
  .share-title { position: fixed; z-index: 10; top: 40px; left: 48px; width: 540px;
    padding: 30px 40px; display: flex; flex-direction: column; gap: 14px; }
  .share-title h1 { margin: 0; font-size: 62px; line-height: 1.15; white-space: nowrap; }
  .share-title p { margin: 0; font-size: 28px; text-wrap: balance; }
`;

await build({ root, logLevel: 'error' });
const server = await preview({ root, logLevel: 'error', server: { port: 4398 } });
const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
);
await mkdir(out, { recursive: true });
try {
  for (const lang of ['en', 'ja']) {
    const base = `http://localhost:${server.port}${lang === 'en' ? '' : `/${lang}`}`;

    const info = await browser.newPage({
      viewport: { width, height: 640 },
      reducedMotion: 'reduce',
    });
    await info.goto(`${base}/`);
    await info.addStyleTag({ content: infoStyle });
    await info.evaluate(() => document.fonts.ready);
    await info.screenshot({
      path: fileURLToPath(new URL(`info-${lang}.png`, out)),
      clip: { x: 0, y: 0, width, height },
    });
    await info.close();

    const game = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    await game.goto(`${base}/game/`);
    await game.locator('[data-game][data-state="ready"]').waitFor();
    await game.locator('[data-scene-skip]').click();
    await game.keyboard.press('Escape');
    await game.locator('[data-open-settings]').click();
    await game.locator('[data-mode="night"]').click();
    await game.locator('[data-settings] [data-close]').click();
    await game.addStyleTag({ content: gameStyle });
    // With the places marked where a Japanese line may break.
    const description = await game.locator('meta[name="description"]').getAttribute('content');
    await game.evaluate(async (description) => {
      const card = document.createElement('div');
      card.className = 'window share-title';
      card.append(document.createElement('h1'), document.createElement('p'));
      card.firstChild.textContent = document.title;
      card.lastChild.textContent = description;
      document.body.append(card);
      await document.fonts.ready;
    }, phrases(description));
    // Long enough for the change to night to be drawn.
    await game.waitForTimeout(1500);
    await game.screenshot({ path: fileURLToPath(new URL(`game-${lang}.png`, out)) });
    await game.close();
  }
} finally {
  await browser.close();
  await server.stop();
}
console.log('Sharing pictures written to public/share/');
