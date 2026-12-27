import { expect, test, type Page } from '@playwright/test';
import { SECTION_IDS } from '../../src/lib/sections';
import { START, STOPS } from '../../src/lib/walk';

const PAGES = [
  { path: '/', game: '/game/', menu: 'Game', button: 'Play the game', note: 'Made for a laptop' },
  { path: '/ja/', game: '/ja/game/', menu: 'ゲーム', button: 'ゲームで遊ぶ', note: 'パソコン向け' },
];

for (const { path, game, menu, button, note } of PAGES) {
  test(`links to the game from ${path}, at every size`, async ({ page }) => {
    await page.goto(path);
    await page.getByRole('link', { name: menu, exact: true }).click();
    await expect(page).toHaveURL(game);

    // The projects in the text link to the game too, so the button is found by its class.
    const play = page.locator('a.play');

    // A smaller window has a link at the top and a button under the text in place of the menu.
    await page.setViewportSize({ width: 1000, height: 700 });
    await page.goto(path);
    await expect(play).toBeVisible();
    await expect(play).toContainText(button);
    await expect(page.getByText(note)).toBeHidden();
    await page.getByRole('link', { name: menu, exact: true }).click();
    await expect(page).toHaveURL(game);
    await page.goto(path);

    // A phone has only the button, which says what the game is made for.
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('link', { name: menu, exact: true })).toBeHidden();
    await expect(page.getByText(note)).toBeVisible();
    await play.click();
    await expect(page).toHaveURL(game);
  });
}

for (const { path, menu } of PAGES) {
  // The system's own cursor shape differs by language, which moved everything after it.
  test(`lines the menu of ${path} up with its game icon`, async ({ page }) => {
    await page.goto(path);
    const link = page.locator('.side-menu').getByRole('link', { name: menu, exact: true });
    const lefts = await link.evaluate(async (game) => {
      await document.fonts.ready;
      const first = game.parentElement!.querySelector('[data-nav]')!;
      const words = document.createRange();
      words.selectNodeContents(first);
      const left = (of: Element | Range) => of.getBoundingClientRect().left;
      return { words: left(words), icon: left(game.querySelector('svg')!) };
    });
    expect(lefts.icon).toBeCloseTo(lefts.words, 0);
    const cursor = await page.evaluate(() =>
      [...document.fonts].some((font) => font.family === 'Cursor' && font.status === 'loaded'),
    );
    expect(cursor).toBe(true);
  });
}

/** Where the hero is in the town, how they are standing and the town row at the top of the screen. */
const town = (page: Page) =>
  page.evaluate(() => {
    const read = (selector: string, name: string) =>
      Number(document.querySelector<HTMLElement>(selector)!.style.getPropertyValue(name));
    return {
      x: read('[data-walker]', '--x'),
      y: read('[data-walker]', '--y'),
      step: read('[data-walker]', '--step'),
      cam: read('[data-scene]', '--cam'),
    };
  });

test('walks down the town as far as the page is scrolled, to each section in turn', async ({
  page,
}) => {
  await page.goto('/');
  const hero = page.locator('[data-walker]');
  await expect.poll(() => town(page)).toMatchObject({ x: START.x, y: START.y });

  let before = (await town(page)).cam;
  for (const id of SECTION_IDS) {
    await page.locator(`[data-nav="${id}"]`).click();
    const { x, y } = STOPS[id];
    await expect.poll(() => town(page)).toMatchObject({ x, y, step: 0 });
    // The view has followed, and the hero is clear of the menu and the window.
    const { cam } = await town(page);
    expect(cam).toBeGreaterThan(before);
    before = cam;
    await expect(hero).toBeInViewport({ ratio: 1 });
    const box = (await hero.boundingBox())!;
    for (const panel of ['.side-menu', `[data-window="${id}"]`]) {
      const other = (await page.locator(panel).boundingBox())!;
      const apart =
        box.x + box.width <= other.x ||
        other.x + other.width <= box.x ||
        box.y + box.height <= other.y ||
        other.y + other.height <= box.y;
      expect(apart, `${panel} covers the hero at ${id}`).toBe(true);
    }
  }

  // The hero only walks while the page is scrolling, and walks back on the way up.
  await page.mouse.wheel(0, -200);
  await expect.poll(async () => (await town(page)).y).toBeLessThan(STOPS.contact.y);
  await page.waitForTimeout(400);
  const stopped = await town(page);
  expect(stopped.step).toBe(0);
  await page.waitForTimeout(400);
  expect(await town(page)).toEqual(stopped);
});

test('jumps from landmark to landmark when motion is reduced', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.mouse.wheel(0, 40);
  await expect.poll(() => town(page)).toMatchObject({ x: STOPS.about.x, y: STOPS.about.y });
});

test('leaves the town still in a narrow window', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await page.goto('/');
  await page.mouse.wheel(0, 900);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
  expect((await town(page)).cam).toBe(0);
  await expect(page.locator('[data-walker]')).toBeHidden();
});

for (const { path } of PAGES) {
  test(`links to email, LinkedIn and GitHub from the first window of ${path}`, async ({ page }) => {
    await page.goto(path);
    const buttons = page.locator('.buttons a');
    await expect(buttons).toHaveCount(3);
    for (const [at, href] of [
      'mailto:koki.ukai@connect.hku.hk',
      'https://www.linkedin.com/in/koki-ukai',
      'https://github.com/kooki1000',
    ].entries()) {
      await expect(buttons.nth(at)).toHaveAttribute('href', href);
    }

    // All three stay on one line on a common small phone.
    await page.setViewportSize({ width: 360, height: 740 });
    const tops = await buttons.evaluateAll((all) => all.map((a) => a.getBoundingClientRect().top));
    expect(new Set(tops).size).toBe(1);
  });
}

for (const { path } of PAGES) {
  test(`opens only GitHub and LinkedIn in a new tab on ${path}`, async ({ page }) => {
    await page.goto(path);
    const links = await page.locator('a[href]').evaluateAll((all) =>
      all.map((a) => ({
        href: a.getAttribute('href')!,
        target: a.getAttribute('target'),
        rel: a.getAttribute('rel'),
      })),
    );
    const away = (href: string) => /(github|linkedin)\.com/.test(href);
    expect(links.filter((link) => away(link.href)).length).toBeGreaterThan(0);
    for (const { href, target, rel } of links) {
      expect({ href, target, rel }).toEqual(
        away(href)
          ? { href, target: '_blank', rel: 'noopener' }
          : { href, target: null, rel: null },
      );
    }
  });
}

/** Which section is at the top of the screen, where a menu link lands one, and how far through. */
const place = (page: Page) =>
  page.evaluate(() => {
    const sections = [...document.querySelectorAll<HTMLElement>('[data-section]')];
    const tops = sections.map((section) => section.getBoundingClientRect().top - 24);
    const at = tops.findLastIndex((top) => top <= 1);
    const end = tops[at + 1] ?? document.documentElement.scrollHeight - scrollY - 24;
    return { id: sections[at]?.dataset.section, share: -tops[at] / (end - tops[at]) };
  });

/** Note, at every frame the reader can see, where the page is scrolled to and where the hero is. */
const watch = (page: Page) =>
  page.addInitScript(() => {
    const seen = { scrolls: new Set<number>(), walks: new Set<string>() };
    Object.assign(window, { seen });
    const look = () => {
      requestAnimationFrame(look);
      const walker = document.querySelector<HTMLElement>('[data-walker]');
      // Still loading, or kept out of sight.
      if (!document.querySelector('footer, aside') || document.querySelector('[data-arriving]'))
        return;
      seen.scrolls.add(Math.round(scrollY));
      seen.walks.add(walker!.getAttribute('style')!);
    };
    requestAnimationFrame(look);
  });

const seen = (page: Page) =>
  page.evaluate(() => {
    const { scrolls, walks } = (
      window as unknown as { seen: { scrolls: Set<number>; walks: Set<string> } }
    ).seen;
    return { scrolls: scrolls.size, walks: walks.size };
  });

const settled = (page: Page) =>
  page.evaluate(() =>
    document.fonts.ready.then(
      () => new Promise<void>((done) => setTimeout(() => requestAnimationFrame(() => done()), 400)),
    ),
  );

for (const size of [undefined, { width: 390, height: 844 }]) {
  const shape = size ? 'on a phone' : 'on a laptop';

  test(`keeps the reader's place when the language changes, ${shape}`, async ({ page }) => {
    if (size) await page.setViewportSize(size);
    await watch(page);
    await page.goto('/');
    await settled(page);
    // Part way through the AFS section.
    await page.evaluate(() => {
      const top = (id: string) => document.getElementById(id)!.getBoundingClientRect().top;
      const into = (top('background') - top('afs')) * 0.4;
      scrollTo({ top: scrollY + top('afs') - 24 + into, behavior: 'instant' });
    });
    await settled(page);
    const before = await place(page);
    expect(before.id).toBe('afs');

    for (const [name, url] of [
      ['日本語', '/ja/'],
      ['EN', '/'],
    ]) {
      // The toggle is out of sight by now on a phone, and clicking it there would scroll to it.
      await page.locator(`[data-lang-link]:text-is("${name}")`).first().dispatchEvent('click');
      await expect(page).toHaveURL(url);
      await settled(page);
      const after = await place(page);
      expect(after.id, name).toBe('afs');
      expect(after.share, name).toBeCloseTo(before.share, 1);
      // It opened there: nothing scrolled, and the hero did not walk, while the reader could see.
      expect(await seen(page), name).toEqual({ scrolls: 1, walks: 1 });
      // A menu link still scrolls smoothly.
      await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'smooth');
    }
  });
}

test('stays at the top when the language is changed there', async ({ page }) => {
  await watch(page);
  await page.goto('/');
  await page.locator('.side-menu').getByRole('link', { name: '日本語' }).click();
  await expect(page).toHaveURL('/ja/');
  await settled(page);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(await seen(page)).toEqual({ scrolls: 1, walks: 1 });
});

test('keeps a title whole beside a long date, and the date inside the page', async ({ page }) => {
  for (const [path, name] of [
    ['/', 'The University of Hong Kong'],
    ['/ja/', '香港大学'],
  ]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const title = page.getByRole('heading', { name, exact: true });
    const date = title.locator('xpath=following-sibling::span');
    for (const width of [320, 390, 620, 800, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const found = await title.evaluate((element) => ({
        height: element.getBoundingClientRect().height,
        line: parseFloat(getComputedStyle(element).lineHeight),
      }));
      expect(Math.round(found.height / found.line), `${path} at ${width}`).toBe(1);
      const past = await date.evaluate(
        (element) =>
          element.getBoundingClientRect().left +
          element.scrollWidth -
          element.parentElement!.getBoundingClientRect().right,
      );
      expect(past, `${path} at ${width}`).toBeLessThan(1);
    }
  }
});
