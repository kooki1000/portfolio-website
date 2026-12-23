/* Finds the way to a clicked point. */
import { clearLine, hits, type Ground, type Point } from './collision.ts';

/** The size of one square of the search grid. */
const CELL = 8;

const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

/**
 * A search over the town's grid. The returned function gives the points to walk through, in order, to get
 * from `from` to `to`, or as close to `to` as the walker can get.
 */
export function router(ground: Ground): (from: Point, to: Point) => Point[] {
  const cols = Math.floor(ground.w / CELL);
  const rows = Math.floor(ground.h / CELL);
  const centre = (i: number): Point => ({
    x: (i % cols) * CELL + CELL / 2,
    y: Math.floor(i / cols) * CELL + CELL / 2,
  });
  const open = Array.from(
    { length: cols * rows },
    (_, i) => !hits(ground, centre(i).x, centre(i).y),
  );
  const cellOf = ({ x, y }: Point) =>
    Math.min(rows - 1, Math.max(0, Math.floor(y / CELL))) * cols +
    Math.min(cols - 1, Math.max(0, Math.floor(x / CELL)));

  /** The squares near a point that feet can reach in a straight line: where a search can begin. */
  const startsFrom = (from: Point) => {
    const i = cellOf(from);
    const near: number[] = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const n = i + dr * cols + dc;
        if (open[n] && clearLine(ground, from, centre(n))) near.push(n);
      }
    }
    return near.length ? near : [i];
  };

  return (from, to) => {
    const far = (i: number) => Math.hypot(centre(i).x - to.x, centre(i).y - to.y);
    const came = new Int32Array(cols * rows).fill(-1);
    const queue = startsFrom(from);
    // A square that came from itself is one the search began at.
    for (const i of queue) came[i] = i;
    let best = queue[0];
    // Breadth-first, remembering the reachable square nearest the target.
    for (let head = 0; head < queue.length; head++) {
      const i = queue[head];
      if (far(i) < far(best)) best = i;
      const c = i % cols;
      const r = Math.floor(i / cols);
      for (const [dc, dr] of NEIGHBOURS) {
        const nc = c + dc;
        const nr = r + dr;
        const n = nr * cols + nc;
        if (nc < 0 || nr < 0 || nc >= cols || nr >= rows || came[n] >= 0 || !open[n]) continue;
        // No cutting corners.
        if (dc && dr && (!open[r * cols + nc] || !open[nr * cols + c])) continue;
        came[n] = i;
        queue.push(n);
      }
    }

    const cells: Point[] = [centre(best)];
    for (let i = best; came[i] !== i; i = came[i]) cells.unshift(centre(came[i]));
    const last = centre(best);
    if (!hits(ground, to.x, to.y) && far(best) < CELL * 1.5 && clearLine(ground, last, to)) {
      cells.push({ x: to.x, y: to.y });
    }

    // Straighten: skip ahead to the furthest point that can be reached in a straight line.
    const path: Point[] = [];
    let at = from;
    for (let i = 0; i < cells.length;) {
      let j = cells.length - 1;
      while (j > i && !clearLine(ground, at, cells[j])) j--;
      at = cells[j];
      path.push(at);
      i = j + 1;
    }
    return path;
  };
}
