/* Follows the reader down the page: marks the current menu item, swaps the side window and walks
   the characters to that section's spot. The page reads fine without it. */
import { SECTION_IDS, type SectionId } from '../lib/sections';
import { Party } from '../lib/walk';

const STEP_MS = 85;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const sections = document.querySelectorAll<HTMLElement>('[data-section]');
const menuLinks = document.querySelectorAll<HTMLElement>('[data-nav]');
const windows = document.querySelectorAll<HTMLElement>('[data-window]');
const sprites = document.querySelectorAll<HTMLElement>('[data-walker]');

const party = new Party();
let current: SectionId = 'about';
let timer: number | undefined;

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

function drawParty() {
  party.members.forEach((walker, i) => {
    const { style } = sprites[i];
    style.setProperty('--x', String(walker.x));
    style.setProperty('--y', String(walker.y));
    style.setProperty('--face', String(walker.face));
    style.setProperty('--step', String(walker.step));
    style.zIndex = String(walker.y);
  });
}

function walkTo(id: SectionId, instantly: boolean) {
  window.clearInterval(timer);
  party.headTo(id);
  if (instantly) {
    while (party.step());
    drawParty();
    return;
  }
  timer = window.setInterval(() => {
    if (!party.step()) window.clearInterval(timer);
    drawParty();
  }, STEP_MS);
}

function show(id: SectionId, instantly = reducedMotion.matches) {
  current = id;
  for (const link of menuLinks) {
    if (link.dataset.nav === id) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
  for (const panel of windows) panel.hidden = panel.dataset.window !== id;
  walkTo(id, instantly);
}

let queued = false;
function onScroll() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    const inView = sectionInView();
    if (inView !== current) show(inView);
  });
}

window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);
// The first position has no walk, even when the page opens part way down.
show(sectionInView(), true);

// Switching language keeps the reader at the same section.
for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-lang-link]')) {
  link.addEventListener('click', () => {
    link.hash = window.scrollY > 0 ? current : '';
  });
}
