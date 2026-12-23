/* Follows the reader down the page: marks the current menu item, swaps the side window and walks
   the hero through the town as far as the reader has scrolled. The page reads fine without it. */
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
  for (const panel of windows) panel.hidden = panel.dataset.window !== id;
}

/** Where each section's landmark falls on the scroll bar. Changes with the page's layout. */
function measure() {
  const tops = Array.from(sections, (section) => section.getBoundingClientRect().top);
  marks = scrollMarks(
    tops.map((top) => top + window.scrollY),
    document.documentElement.scrollHeight - window.innerHeight,
  );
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
  measure();
  show(sectionInView());
  walk(false);
}

window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onLayout);
reducedMotion.addEventListener('change', onLayout);
// Heights change as the font arrives. This also runs once at the start.
new ResizeObserver(onLayout).observe(column);

// Switching language keeps the reader at the same section.
for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-lang-link]')) {
  link.addEventListener('click', () => {
    link.hash = window.scrollY > 0 ? current : '';
  });
}
