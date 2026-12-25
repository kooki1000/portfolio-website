/* The walk through the information page's town. The page's scroll position decides how far along the
   road the hero is, so they walk only while the reader scrolls, and the view follows them down.
   Positions are the top left of a 16 x 25 character frame, in art pixels on the town picture that
   tools/art/info_town.py draws. */
import { SECTION_IDS, type SectionId } from './sections.ts';

/** Rows of a walking sheet. */
export const FACE = { down: 0, up: 1, left: 2, right: 3 } as const;

export type Face = (typeof FACE)[keyof typeof FACE];

export interface Point {
  x: number;
  y: number;
}

export interface Walker extends Point {
  face: Face;
  step: 0 | 1;
}

export const TOWN_WIDTH = 480;
export const TOWN_HEIGHT = 1000;
/** The middle of the road, which is also the only way over the water. */
export const ROAD_X = 232;

/** At the temple door, before the reader has scrolled. */
export const START: Point & { face: Face } = { x: ROAD_X, y: 118, face: FACE.down };

/** Where the hero stands for each section, beside its landmark and facing it. */
export const STOPS: Record<SectionId, Point & { face: Face }> = {
  about: { x: 222, y: 164, face: FACE.left }, // the greeting board
  experience: { x: 222, y: 278, face: FACE.left }, // the first market stall
  business: { x: 242, y: 292, face: FACE.right }, // the market stall with the trophy
  activities: { x: 242, y: 364, face: FACE.right }, // the festival stage
  tech: { x: 222, y: 420, face: FACE.left }, // the workshop's screen
  afs: { x: 242, y: 482, face: FACE.right }, // the globe and flags
  background: { x: 242, y: 540, face: FACE.right }, // the map
  beyond: { x: 222, y: 682, face: FACE.left }, // the telescope, stall and suitcases
  contact: { x: 242, y: 815, face: FACE.right }, // the postbox
};

/** Art pixels walked between one frame of the walk and the other. */
const STRIDE = 8;
/** Scroll pixels either side of a section's mark in which the hero stays at its landmark, or less
    where the marks are close together. */
const DWELL = 40;
/** The least scroll between two marks, when the last sections cannot reach the top. */
const MIN_GAP = 120;
/** How far down the screen the hero is kept, above the section window. */
const EYE_LINE = 0.42;
/** A section's heading lands this far below the top: its scroll-margin-top. */
export const LANDING = 24;

/** The walk's corners: down the road, a few steps aside to each landmark and back again. */
export const ROUTE: readonly Point[] = [
  START,
  ...SECTION_IDS.flatMap((id) => {
    const { x, y } = STOPS[id];
    const onRoad = { x: ROAD_X, y };
    return [onRoad, { x, y }, onRoad];
  }),
].slice(0, -1);

/** How far along the route each corner is. */
const REACHED = ROUTE.reduce<number[]>((done, corner, i) => {
  if (i === 0) return [0];
  const last = ROUTE[i - 1];
  return [...done, done[i - 1] + Math.abs(corner.x - last.x) + Math.abs(corner.y - last.y)];
}, []);

/** How far along the route the start and then each section's landmark are. */
export const STOP_DISTANCES: readonly number[] = [
  0,
  ...SECTION_IDS.map((_, i) => REACHED[i * 3 + 2]),
];

/**
 * The scroll positions that go with STOP_DISTANCES: the top of the page, then where a menu link to
 * each section lands. The last sections cannot reach the top, so they share out the end of the page.
 */
export function scrollMarks(sectionTops: number[], maxScroll: number): number[] {
  return sectionTops.reduce(
    (marks, top, i) => {
      const room = maxScroll - (sectionTops.length - 1 - i) * MIN_GAP;
      return [...marks, Math.max(marks[i] + MIN_GAP, Math.min(top - LANDING, room))];
    },
    [0],
  );
}

/** How far along the route the hero is at a scroll position. */
export function distanceAt(scroll: number, marks: number[]): number {
  for (let i = 0; i + 1 < marks.length; i++) {
    const dwell = Math.min(DWELL, (marks[i + 1] - marks[i]) / 6);
    const from = i === 0 ? marks[0] : marks[i] + dwell;
    const to = marks[i + 1] - dwell;
    if (scroll <= from) return STOP_DISTANCES[i];
    if (scroll < to) {
      const share = (scroll - from) / (to - from);
      return STOP_DISTANCES[i] + share * (STOP_DISTANCES[i + 1] - STOP_DISTANCES[i]);
    }
  }
  return STOP_DISTANCES[marks.length - 1];
}

function facing(from: Point, to: Point): Face {
  if (to.x !== from.x) return to.x < from.x ? FACE.left : FACE.right;
  return to.y < from.y ? FACE.up : FACE.down;
}

/**
 * The hero at a distance along the route. While the reader is scrolling they walk, forwards or
 * backwards. Once the reader stops they stand, and turn to the landmark if they are at one.
 */
export function walkerAt(distance: number, backwards: boolean, moving: boolean): Walker {
  const next = REACHED.findIndex((reached, i) => i > 0 && reached >= distance);
  const end = next === -1 ? ROUTE.length - 1 : next;
  const from = ROUTE[end - 1];
  const to = ROUTE[end];
  const share = (distance - REACHED[end - 1]) / (REACHED[end] - REACHED[end - 1]);
  const x = Math.round(from.x + (to.x - from.x) * share);
  const y = Math.round(from.y + (to.y - from.y) * share);

  if (moving) {
    const face = backwards ? facing(to, from) : facing(from, to);
    return { x, y, face, step: Math.floor(distance / STRIDE) % 2 === 0 ? 0 : 1 };
  }
  const stop = [START, ...SECTION_IDS.map((id) => STOPS[id])].find(
    (place) => place.x === x && place.y === y,
  );
  return { x, y, face: stop?.face ?? (backwards ? FACE.up : FACE.down), step: 0 };
}

/** The town row at the top of the screen: the view follows the hero and stops at the town's ends. */
export function cameraAt(heroY: number, viewHeight: number): number {
  const wanted = Math.round(heroY + 12 - viewHeight * EYE_LINE);
  return Math.max(0, Math.min(wanted, Math.floor(TOWN_HEIGHT - viewHeight)));
}
