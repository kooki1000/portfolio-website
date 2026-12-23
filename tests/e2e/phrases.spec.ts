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
      const nodes = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
        const text = node.textContent!;
        let last: DOMRect | undefined;
        for (let i = 0; i < text.length; i++) {
          if (/[\s\u200b、。！？」]/.test(text[i])) {
            // A line may break here, or after any closing mark.
            last = undefined;
            continue;
          }
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const rect = range.getClientRects()[0];
          if (!rect) continue;
          if (last && rect.top > last.top + last.height / 2) {
            found.push(`${text.slice(0, i)} / ${text.slice(i)}`);
          }
          last = rect;
        }
      }
    }
    return found;
  }, selector);

for (const width of [360, 1000, 1440]) {
  test(`keeps phrases whole on the information page, ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/ja/');
    await page.evaluate(() => document.fonts.ready);
    expect(await faults(page, 'h1, h2, h3, p, a, dt, dd, figcaption')).toEqual([]);
  });
}

// Not narrower: WebKit may leave an opening 「 at the end of a line, whatever the page asks for, and
// a few lines do so in a small window.
for (const width of [1000, 1280, 1440]) {
  test(`keeps phrases whole in the game, ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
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
            line.textContent = text;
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
    // The games' windows, each with its how-to text.
    await page.evaluate(() => {
      for (const ui of document.querySelectorAll<HTMLElement>('[data-game-ui]')) ui.hidden = false;
    });
    expect(await faults(page, '[data-game-ui] p')).toEqual([]);
  });
}
