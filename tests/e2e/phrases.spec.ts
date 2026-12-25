/* Japanese lines break only where the build has marked the end of a phrase, in every browser. */
import { expect, test, type Page } from '@playwright/test';

/** Lines that break inside a phrase, and boxes that their text runs out of. */
const faults = (page: Page, selector: string) =>
  page.evaluate((within) => {
    const found: string[] = [];
    const range = document.createRange();
    for (const box of document.querySelectorAll<HTMLElement>(within)) {
      if (!box.getClientRects().length) continue;
      if (box.scrollWidth > box.clientWidth + 1 && getComputedStyle(box).display !== 'inline') {
        found.push(`runs over: ${box.textContent!.trim()}`);
      }
      const nodes = document.createTreeWalker(box, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      let last: DOMRect | undefined;
      let before = '';
      for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
        if (node instanceof Element) {
          // Only the spans round a phrase or a line leave the text running on.
          if (!node.matches('span:not([class]), .whole')) last = undefined;
          continue;
        }
        const text = node.textContent!;
        for (let i = 0; i < text.length; i++) {
          if (/[\s\u200b]/.test(text[i])) {
            // A line may break here.
            last = undefined;
            continue;
          }
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const rect = range.getClientRects()[0];
          if (!rect) continue;
          if (last && rect.top > last.top + last.height / 2) {
            found.push(`${before} / ${text.slice(i)}`);
          }
          last = rect;
          before = (before + text[i]).slice(-12);
        }
      }
    }
    return found;
  }, selector);

for (const width of [320, 360, 608, 1000, 1440]) {
  test(`keeps phrases whole on the information page, ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/ja/');
    await page.evaluate(() => document.fonts.ready);
    expect(await faults(page, 'h1, h2, h3, p, a, dt, dd, .title')).toEqual([]);
  });
}

for (const [width, height] of [
  [700, 700],
  [720, 460],
  [1000, 700],
  [1280, 720],
  [1440, 900],
]) {
  test(`keeps phrases whole in the game, ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/ja/game/');
    await expect(page.locator('[data-game]')).toHaveAttribute('data-state', 'ready');
    await page.locator('[data-scene-skip]').click();
    await expect(page.locator('[data-opening]')).toBeHidden();
    // Everything that is ever said, shown at once in copies of the box that says it.
    const said = await page.evaluate(() => {
      const lines = new Set<string>();
      for (const words of document.querySelectorAll('[data-game] script[type*="json"]')) {
        JSON.parse(words.textContent!, (_, value) => {
          if (typeof value === 'string') lines.add(value.replace(/\{\w+\}/g, '30'));
          return value;
        });
      }
      const show = (selector: string, texts: Iterable<string>) => {
        const box = document.querySelector<HTMLElement>(selector)!;
        for (let up = box; !up.matches('[data-game]'); up = up.parentElement!) up.hidden = false;
        box.replaceChildren(
          ...[...texts].map((text) => {
            const line = document.createElement('span');
            line.className = 'line-under-test';
            line.style.display = 'block';
            window.lanternTown!.setLine(line, text);
            return line;
          }),
        );
      };
      show('[data-typed]', lines);
      const stall = document.querySelector('[data-game-ui="stall"] script')!.textContent!;
      show('[data-stall-say]', Object.values(JSON.parse(stall).guide as Record<string, string>));
      show('[data-scene-caption]', lines);
      return lines.size;
    });
    expect(said).toBeGreaterThan(150);
    expect(await faults(page, '.line-under-test')).toEqual([]);
    // The games' windows, with their how-to texts, labels and buttons.
    await page.evaluate(() => {
      for (const ui of document.querySelectorAll<HTMLElement>('[data-game-ui]')) ui.hidden = false;
    });
    expect(await faults(page, '[data-game-ui] :is(h2, p, dt, button)')).toEqual([]);
  });
}

test('leaves no marks in text copied from the information page', async ({ page }) => {
  await page.goto('/ja/');
  const copied = await page.evaluate(() => {
    getSelection()!.selectAllChildren(document.querySelector('main')!);
    return getSelection()!.toString();
  });
  expect(copied).toContain('自己紹介');
  expect(copied).not.toContain('\u200b');
});
