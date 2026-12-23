/* Trying to leave town: walking into the forest round it, or clicking to go past it. */
import type { Point } from './collision.ts';
import type { Keys } from './walker.ts';

/** Where the forest begins: [left, top, right, bottom]. */
export type Edge = readonly [number, number, number, number];

/** How close to the forest counts as there, in art pixels. Feet stop about 5 short of it. */
const AT = 7;
/** How close a walk toward a click past the edge must end. */
const NEAR = 16;
/** How far inside the edge a click still means going past it: the nearest trees reach this far. */
const TREES = 10;

/** Whether the keys held push the visitor, standing at `at`, into the forest. */
function pushes([left, top, right, bottom]: Edge, { x, y }: Point, keys: Readonly<Keys>) {
  const dx = Number(keys.right) - Number(keys.left);
  const dy = Number(keys.down) - Number(keys.up);
  return (
    (dx < 0 && x < left + AT) ||
    (dx > 0 && x > right - AT) ||
    (dy < 0 && y < top + AT) ||
    // The feet are at the foot of the picture, so they go right up to the southern edge.
    (dy > 0 && y > bottom - 3)
  );
}

export class Leaving {
  /** Whether the next push is a new try, and not the last one still held. */
  private fresh = true;
  /** Whether a click past the edge is being walked toward. */
  private sought = false;
  private readonly edge: Edge;

  constructor(edge: Edge) {
    this.edge = edge;
  }

  /** A clicked point to walk to, or null when the walk is for something else. */
  click(point: Point | null) {
    const [left, top, right, bottom] = this.edge;
    this.sought =
      !!point &&
      (point.x < left + TREES || point.x > right - TREES || point.y < top || point.y > bottom);
  }

  /** Call each frame that the visitor is free to walk. Says whether they have just tried to leave. */
  tries(at: Point, keys: Readonly<Keys>, walking: boolean): boolean {
    const pushing = pushes(this.edge, at, keys);
    let tried = pushing && this.fresh;
    this.fresh = !pushing;
    // Steering by keys gives up the walk to the click.
    if (keys.up || keys.down || keys.left || keys.right) this.sought = false;
    if (this.sought && !walking) {
      this.sought = false;
      const [left, top, right, bottom] = this.edge;
      tried ||=
        at.x < left + NEAR || at.x > right - NEAR || at.y < top + NEAR || at.y > bottom - NEAR;
    }
    return tried;
  }
}
