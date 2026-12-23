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
