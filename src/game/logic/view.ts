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

/** A view of close to 480 x 300 art pixels that covers a window of the given CSS size. */
export function viewFor(cssWidth: number, cssHeight: number, dpr: number): View {
  const deviceWidth = cssWidth * dpr;
  const deviceHeight = cssHeight * dpr;
  // Rounds up to the next whole size once it is 40% of the way there.
  const fit = Math.min(deviceWidth / WIDTH, deviceHeight / HEIGHT);
  const pixel = Math.max(2, Math.floor(fit + 0.6));
  return {
    pixel,
    width: Math.ceil(deviceWidth / pixel),
    height: Math.ceil(deviceHeight / pixel),
    zoom: pixel / dpr,
  };
}
