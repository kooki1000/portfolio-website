/** Somewhere the visitor can use: a person or a thing. (x, y) is where to stand, r how close is enough. */
export interface Spot {
  key: string;
  x: number;
  y: number;
  r: number;
  /** The area that can be clicked: [x, y, width, height]. */
  hit: [number, number, number, number];
}

/** The spot under a clicked point, if any. */
export function spotAt<T extends Spot>(spots: readonly T[], x: number, y: number): T | undefined {
  return spots.find(({ hit: [hx, hy, w, h] }) => x >= hx && x < hx + w && y >= hy && y < hy + h);
}

/** The spot the visitor is close enough to use, if any. With several, the one best centred. */
export function nearest<T extends Spot>(spots: readonly T[], x: number, y: number): T | undefined {
  let best: T | undefined;
  let closeness = 1;
  for (const spot of spots) {
    const d = Math.hypot(x - spot.x, y - spot.y) / spot.r;
    if (d < closeness) {
      best = spot;
      closeness = d;
    }
  }
  return best;
}
