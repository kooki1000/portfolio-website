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

/** A view of close to 480 x 300 art pixels that covers a window of the given CSS size. */
export function viewFor(cssWidth: number, cssHeight: number, dpr: number): View {
  const deviceWidth = cssWidth * dpr;
  const deviceHeight = cssHeight * dpr;
  // Rounds up to the next whole size once it is 40% of the way there.
  const fit = Math.min(deviceWidth / WIDTH, deviceHeight / HEIGHT);
  const pixel = Math.max(2, Math.floor(fit + 0.6));
  const zoom = pixel / dpr;
  return {
    pixel,
    width: toWholeCss(Math.ceil(deviceWidth / pixel), zoom),
    height: toWholeCss(Math.ceil(deviceHeight / pixel), zoom),
    zoom,
  };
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
