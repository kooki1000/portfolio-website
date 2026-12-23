/** A position in the town, in art pixels. */
export interface Point {
  x: number;
  y: number;
}

/** What walking needs to know about the town. */
export interface Ground {
  w: number;
  h: number;
  /** Solid areas: [x, y, width, height]. */
  blocked: readonly (readonly [number, number, number, number])[];
}

/** Whether feet at (x, y), a box 10 wide and 6 deep, would be in something solid. */
export function hits(ground: Ground, x: number, y: number): boolean {
  if (x < 6 || y < 8 || x > ground.w - 6 || y > ground.h - 3) return true;
  return ground.blocked.some(
    ([bx, by, bw, bh]) => x + 5 > bx && x - 5 < bx + bw && y + 1 > by && y - 5 < by + bh,
  );
}

/** The open range of t in 0..1 for which `from + t * delta` lies strictly between low and high. */
function within(from: number, delta: number, low: number, high: number): [number, number] {
  if (delta === 0) return from > low && from < high ? [0, 1] : [1, 0];
  const a = (low - from) / delta;
  const b = (high - from) / delta;
  return [Math.max(0, Math.min(a, b)), Math.min(1, Math.max(a, b))];
}

/** Whether feet can go in a straight line from a to b, both of them on open ground. */
export function clearLine(ground: Ground, a: Point, b: Point): boolean {
  return !ground.blocked.some(([bx, by, bw, bh]) => {
    // The same margins as in hits().
    const [fromX, toX] = within(a.x, b.x - a.x, bx - 5, bx + bw + 5);
    const [fromY, toY] = within(a.y, b.y - a.y, by - 1, by + bh + 5);
    return Math.max(fromX, fromY) < Math.min(toX, toY);
  });
}

/** How far to the side a walker looks for a way round a corner. */
const SLIDE = 7;

/**
 * Move feet by at most one pixel along each axis, stopping at solid things. Walking straight into the
 * edge of a bridge or a flight of stairs slides the walker onto it. Changes `at` and says whether it moved.
 */
export function step(ground: Ground, at: Point, dx: number, dy: number): boolean {
  let moved = false;
  if (dx && !hits(ground, at.x + dx, at.y)) {
    at.x += dx;
    moved = true;
  }
  if (dy && !hits(ground, at.x, at.y + dy)) {
    at.y += dy;
    moved = true;
  }
  if (moved || (dx && dy)) return moved;

  for (let n = 1; n <= SLIDE; n++) {
    for (const side of [1, -1]) {
      if (
        dx &&
        !hits(ground, at.x + Math.sign(dx), at.y + side * n) &&
        !hits(ground, at.x, at.y + side)
      ) {
        at.y += side * Math.min(1, Math.abs(dx));
        return true;
      }
      if (
        dy &&
        !hits(ground, at.x + side * n, at.y + Math.sign(dy)) &&
        !hits(ground, at.x + side, at.y)
      ) {
        at.x += side * Math.min(1, Math.abs(dy));
        return true;
      }
    }
  }
  return false;
}
