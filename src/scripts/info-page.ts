/* Follows the reader down the page: marks the current menu item, swaps the side window and walks
   the hero through the town as far as the reader has scrolled. It also keeps the reader's place
   when they switch language. The page reads fine without it. */
import { PLACE_KEY, placeAt, scrollFor, stretchEdges, type Place } from '../lib/place';
import { SECTION_IDS, type SectionId } from '../lib/sections';
import {
  cameraAt,
  distanceAt,
  scrollMarks,
  STOP_DISTANCES,
  TOWN_WIDTH,
  walkerAt,
} from '../lib/walk';

/** How long after the last scroll the hero stops walking. */
const REST_MS = 150;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
/* The wide layout, the only one with a hero. See Scene.astro. */
const wide = window.matchMedia('(min-width: 1180px) and (min-height: 640px)');
const column = document.querySelector<HTMLElement>('main')!;
const sections = document.querySelectorAll<HTMLElement>('[data-section]');
const menuLinks = document.querySelectorAll<HTMLElement>('[data-nav]');
const windows = document.querySelectorAll<HTMLElement>('[data-window]');
const scene = document.querySelector<HTMLElement>('[data-scene]')!;
const town = scene.querySelector<HTMLElement>('[data-town]')!;
const sprite = scene.querySelector<HTMLElement>('[data-walker]')!;

let current: SectionId = 'about';
let marks: number[] = [];
let walked = 0;
let backwards = false;
let rest: number | undefined;
/** The place to open at, after a switch of language, until the page has settled there. */
let arriving: Place | null = takePlace();

/**
 * A section is current once its top passes 35% of the way down the screen. A short section stays
 * current while its heading is still on screen, so that a menu link never lands on the next one.
 */
function sectionInView(): SectionId {
  const atBottom =
    window.scrollY > 0 &&
    window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8;
  if (atBottom) return SECTION_IDS[SECTION_IDS.length - 1];

  let inView: SectionId = SECTION_IDS[0];
  for (const section of sections) {
    const { top } = section.getBoundingClientRect();
    if (top >= window.innerHeight * 0.35) break;
    inView = section.dataset.section as SectionId;
    if (top >= 0) break;
  }
  return inView;
}

function show(id: SectionId) {
  current = id;
  for (const link of menuLinks) {
    if (link.dataset.nav === id) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
  for (const panel of windows) {
    panel.hidden = panel.dataset.window !== id;
    // The window the reader was looking at is simply there again, without popping up.
    if (panel.hidden) panel.style.removeProperty('animation');
    else if (arriving !== null) panel.style.animation = 'none';
  }
}

/** How far down the page each section starts. */
const sectionTops = () =>
  Array.from(sections, (section) => section.getBoundingClientRect().top + window.scrollY);

const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;

/** Where each section's landmark falls on the scroll bar. Changes with the page's layout. */
function measure() {
  marks = scrollMarks(sectionTops(), maxScroll());
}

const edges = () => stretchEdges(sectionTops(), document.documentElement.scrollHeight);

/** The place kept by the language link that opened this page, if one did. */
function takePlace(): Place | null {
  try {
    const kept = JSON.parse(sessionStorage.getItem(PLACE_KEY) ?? 'null');
    sessionStorage.removeItem(PLACE_KEY);
    return kept?.path === location.pathname ? kept.place : null;
  } catch {
    return null;
  }
}

/** At once: the smooth scrolling of theme.css is for the menu links. */
function settle() {
  if (arriving === null) return;
  const top = scrollFor(arriving, edges(), maxScroll());
  window.scrollTo({ top, behavior: 'instant' });
}

/** Puts the hero and the view where the scroll position says. */
function walk(scrolling: boolean) {
  if (!wide.matches) {
    scene.style.removeProperty('--cam');
    return;
  }
  // With reduced motion the hero jumps from one landmark to the next, and the view with them.
  let distance = distanceAt(window.scrollY, marks);
  if (reducedMotion.matches) {
    distance = window.scrollY > 0 ? STOP_DISTANCES[SECTION_IDS.indexOf(current) + 1] : 0;
  }
  const moving = scrolling && !reducedMotion.matches && distance !== walked;
  if (distance !== walked) backwards = distance < walked;
  walked = distance;

  const { x, y, face, step } = walkerAt(distance, backwards, moving);
  sprite.style.setProperty('--x', String(x));
  sprite.style.setProperty('--y', String(y));
  sprite.style.setProperty('--face', String(face));
  sprite.style.setProperty('--step', String(step));
  const px = town.getBoundingClientRect().width / TOWN_WIDTH;
  scene.style.setProperty('--cam', String(cameraAt(y, scene.clientHeight / px)));
}

let queued = false;
function onScroll() {
  window.clearTimeout(rest);
  rest = window.setTimeout(() => walk(false), REST_MS);
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    const inView = sectionInView();
    if (inView !== current) show(inView);
    walk(true);
  });
}

/* Also the first draw: it has no walk, even when the page opens part way down. */
function onLayout() {
  settle();
  measure();
  show(sectionInView());
  walk(false);
}

window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onLayout);
reducedMotion.addEventListener('change', onLayout);
// Heights change as the font arrives. This also runs once at the start.
new ResizeObserver(onLayout).observe(column);

/* The page stays out of sight until it is where the reader was: see InfoPage.astro. */
const reveal = () => document.documentElement.removeAttribute('data-arriving');
if (arriving === null) reveal();
else {
  // A reader who moves before the page has settled is left where they go.
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
    window.addEventListener(type, () => (arriving = null), { once: true, passive: true });
  }
  onLayout();
  // The words move as the font arrives, so the place is taken up once more then.
  void document.fonts.ready.then(() => {
    onLayout();
    arriving = null;
    reveal();
  });
  // A slow font does not keep the page out of sight.
  window.setTimeout(reveal, 500);
}

// Switching language keeps the reader where they are, on the page that opens.
for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-lang-link]')) {
  link.addEventListener('click', (event) => {
    // A new tab or window starts at the top, as any link does.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const place = placeAt(window.scrollY, edges(), maxScroll());
    try {
      sessionStorage.setItem(PLACE_KEY, JSON.stringify({ path: link.pathname, place }));
    } catch {
      // Without storage the other page opens at the top.
    }
  });
}
