import type { Point } from './collision.ts';

/** How much of the town a window shows, and how big one art pixel is drawn. */
export interface View {
  /** Device pixels for one art pixel. Always a whole number, so the art stays crisp. */
  pixel: number;
  /** The visible area, in art pixels. */
  width: number;
  height: number;
  /** CSS pixels for one art pixel. */
  zoom: number;
}

/** The area the town is designed to be seen at: 480 x 300, three times that on a 1440 x 900 screen. */
const WIDTH = 480;
const HEIGHT = 290;

/**
 * How far along a place the view starts, along one side: following `centre`, stopping at the place's
 * edges, and holding a place smaller than the view in the middle.
 */
export const scrollAlong = (centre: number, view: number, place: number) =>
  view > place
    ? Math.round((place - view) / 2)
    : Math.round(Math.min(place - view, Math.max(0, centre - view / 2)));

/**
 * The first size from `size` up that is a whole number of CSS pixels wide. A canvas with a fraction of a
 * CSS pixel is snapped by the browser, which draws one row or column of the art a screen pixel narrow.
 */
function toWholeCss(size: number, zoom: number): number {
  // Stops after a few tries, for screen densities where no size comes out whole.
  for (let n = size; n < size + 20; n++) {
    if (Math.abs(n * zoom - Math.round(n * zoom)) < 1e-6) return n;
  }
  return size;
}

/** A view that covers a window of the given CSS size, with `pixel` device pixels to an art pixel. */
export function viewAt(cssWidth: number, cssHeight: number, dpr: number, pixel: number): View {
  const zoom = pixel / dpr;
  return {
    pixel,
    width: toWholeCss(Math.ceil((cssWidth * dpr) / pixel), zoom),
    height: toWholeCss(Math.ceil((cssHeight * dpr) / pixel), zoom),
    zoom,
  };
}

/** A view of close to 480 x 300 art pixels that covers a window of the given CSS size. */
export function viewFor(cssWidth: number, cssHeight: number, dpr: number): View {
  // Rounds up to the next whole size once it is 40% of the way there.
  const fit = Math.min((cssWidth * dpr) / WIDTH, (cssHeight * dpr) / HEIGHT);
  return viewAt(cssWidth, cssHeight, dpr, Math.max(2, Math.floor(fit + 0.6)));
}

/** The room the dumpling stall's windows need around its picture, in CSS pixels. */
export const STALL_ROOM = {
  /** A window at one side, with its margins. */
  side: 204,
  /** The margin above the picture, or beside it. */
  edge: 8,
  /** The window along the bottom: with its cards in one row, and in a screen too narrow for that. */
  foot: 114,
  wrapped: 170,
  narrow: 960,
  /** The least height of screen on which the side windows can stack above the bottom one. */
  stack: 540,
};

/**
 * How big the stall's picture of `wide` x `high` art pixels can be drawn: as many whole device pixels
 * to each as leave its windows clear, and no fewer than `least`. With `sides` 2 there is room for a
 * window on each side of it, and with 1 the side windows stack on the right.
 */
export function fitStall(
  cssWidth: number,
  cssHeight: number,
  dpr: number,
  [wide, high]: readonly number[],
  least: number,
): { pixel: number; sides: 1 | 2 } {
  const across = (taken: number) => Math.floor(((cssWidth - taken) * dpr) / wide);
  const foot = cssWidth < STALL_ROOM.narrow ? STALL_ROOM.wrapped : STALL_ROOM.foot;
  const down = Math.floor(((cssHeight - STALL_ROOM.edge - foot) * dpr) / high);
  const between = across(2 * STALL_ROOM.side);
  const stacks = cssHeight >= STALL_ROOM.stack;
  const beside = stacks ? across(STALL_ROOM.side + STALL_ROOM.edge) : between;
  const pixel = Math.max(least, Math.min(down, beside));
  const sides = stacks && between < pixel && beside >= pixel ? 1 : 2;
  return { pixel, sides };
}

/** Something on the screen, in CSS pixels. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** The room to leave beside what is in the way, and the least of it that will do. */
const SPACE = 8;
const ENOUGH = 6;

/**
 * Where to centre something of this size so that it covers none of the boxes and stays on the screen:
 * as near to `wanted` as can be, moving up or down before sideways. Undefined where there is no room.
 */
export function clearOfBoxes(
  wanted: Point,
  size: { width: number; height: number },
  boxes: readonly Box[],
  screen: { width: number; height: number },
): Point | undefined {
  const halfWide = size.width / 2;
  const halfHigh = size.height / 2;
  const free = ({ x, y }: Point) =>
    x >= halfWide &&
    x <= screen.width - halfWide &&
    y >= halfHigh &&
    y <= screen.height - halfHigh &&
    boxes.every(
      (box) =>
        x + halfWide <= box.left - ENOUGH ||
        x - halfWide >= box.right + ENOUGH ||
        y + halfHigh <= box.top - ENOUGH ||
        y - halfHigh >= box.bottom + ENOUGH,
    );
  const far = ({ x, y }: Point) => Math.hypot(x - wanted.x, y - wanted.y);
  const beside = boxes.flatMap((box) => [
    box.left - SPACE - halfWide,
    box.right + SPACE + halfWide,
  ]);
  const overAndUnder = boxes.flatMap((box) => [
    box.top - SPACE - halfHigh,
    box.bottom + SPACE + halfHigh,
  ]);
  for (const columns of [[wanted.x], [wanted.x, ...beside]]) {
    const places = columns
      .flatMap((x) => [wanted.y, ...overAndUnder].map((y) => ({ x, y })))
      .filter(free);
    if (places.length) return places.sort((a, b) => far(a) - far(b))[0];
  }
}
