/* The visitor's character: walking by keys or along a route, with companions following behind. */
import { hits, step, type Ground, type Point } from './collision.ts';
import { router } from './route.ts';

/** Art pixels a second. */
export const WALK = 100;
export const RUN = 175;

/** 0 down, 1 up, 2 left, 3 right: the rows of chars.png. */
export type Facing = 0 | 1 | 2 | 3;

/** The direction keys being held. */
export interface Keys {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  run: boolean;
}

export const NO_KEYS: Readonly<Keys> = {
  up: false,
  down: false,
  left: false,
  right: false,
  run: false,
};

export interface Footprint extends Point {
  facing: Facing;
}

/** How much of the path behind is remembered for the companions, in art pixels. */
const TRAIL = 60;
/** The step from a walker to the space behind them, for each facing. */
const BEHIND = [
  [0, -1],
  [0, 1],
  [1, 0],
  [-1, 0],
] as const;

/** A footprint, and how far the walker had gone when leaving it. */
interface Mark extends Footprint {
  at: number;
}

export const facingTowards = (dx: number, dy: number): Facing =>
  Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : dy < 0 ? 1 : 0;

export class Walker {
  x: number;
  y: number;
  facing: Facing;
  moving = false;
  /** How far the walker has gone, which times the walk animation. */
  distance = 0;
  private path: Point[] = [];
  /** The path behind, newest first. */
  private trail: Mark[] = [];
  private ground!: Ground;
  private route!: (from: Point, to: Point) => Point[];

  constructor(ground: Ground, x: number, y: number, facing: Facing) {
    this.x = x;
    this.y = y;
    this.facing = facing;
    this.walkOn(ground);
    this.lineUp();
  }

  /** Walk on other ground from now on: another place, or the same one with something moved. */
  walkOn(ground: Ground) {
    this.ground = ground;
    this.route = router(ground);
    this.path = [];
  }

  /** Where the route being followed ends, if one is. */
  get goal(): Point | undefined {
    return this.path.at(-1);
  }

  /** Whether there is still a route to follow. */
  get walking() {
    return this.path.length > 0;
  }

  walkTo(x: number, y: number) {
    this.path = this.route({ x: this.x, y: this.y }, { x, y });
  }

  /** Stop, and turn to look at a point. */
  lookAt(x: number, y: number) {
    this.path = [];
    this.moving = false;
    // From the face, not the feet.
    this.facing = facingTowards(x - this.x, y - (this.y - 10));
  }

  /** Give up any walk that is under way. */
  stop() {
    this.path = [];
    this.moving = false;
  }

  /** Go straight to a place, as the map does. */
  jump(x: number, y: number, facing: Facing) {
    this.x = x;
    this.y = y;
    this.facing = facing;
    this.path = [];
    this.moving = false;
    this.lineUp();
  }

  /** Where the companion who walks this far behind stands. */
  follower(behind: number): Footprint {
    const at = this.distance - behind;
    let newer: Mark = { x: this.x, y: this.y, facing: this.facing, at: this.distance };
    for (const older of this.trail) {
      if (older.at <= at) {
        const k = newer.at > older.at ? (at - older.at) / (newer.at - older.at) : 0;
        return {
          x: older.x + (newer.x - older.x) * k,
          y: older.y + (newer.y - older.y) * k,
          facing: newer.facing,
        };
      }
      newer = older;
    }
    return newer;
  }

  update(seconds: number, keys: Readonly<Keys>) {
    const speed = (keys.run ? RUN : WALK) * seconds;
    const dx = Number(keys.right) - Number(keys.left);
    const dy = Number(keys.down) - Number(keys.up);
    const before = { x: this.x, y: this.y };
    if (dx || dy) {
      // Keys take over from a route.
      this.path = [];
      const length = Math.hypot(dx, dy);
      for (let left = speed; left > 0; left -= 1) {
        const s = Math.min(1, left);
        step(this.ground, this, (dx / length) * s, (dy / length) * s);
      }
      this.facing = facingTowards(dx, dy);
    } else {
      this.follow(speed);
    }
    const moved = Math.hypot(this.x - before.x, this.y - before.y);
    this.moving = moved > 0.01;
    if (!this.moving) return;
    this.distance += moved;
    this.trail.unshift({ x: this.x, y: this.y, facing: this.facing, at: this.distance });
    // Keep one mark beyond the length needed, to measure from.
    while (this.trail.length > 1 && this.trail[this.trail.length - 2].at < this.distance - TRAIL) {
      this.trail.pop();
    }
  }

  private follow(distance: number) {
    let left = distance;
    while (left > 0 && this.path.length) {
      const next = this.path[0];
      const dx = next.x - this.x;
      const dy = next.y - this.y;
      const gap = Math.hypot(dx, dy);
      if (gap > 0.1) this.facing = facingTowards(dx, dy);
      if (gap <= left) {
        this.x = next.x;
        this.y = next.y;
        left -= gap;
        this.path.shift();
      } else {
        this.x += (dx / gap) * left;
        this.y += (dy / gap) * left;
        left = 0;
      }
    }
  }

  /** Put the companions in a line behind the walker, as far back as there is room. */
  private lineUp() {
    const [bx, by] = BEHIND[this.facing];
    let at = { x: this.x, y: this.y };
    this.trail = [];
    for (let i = 0; i < TRAIL; i++) {
      const next = { x: at.x + bx, y: at.y + by };
      if (!hits(this.ground, next.x, next.y)) at = next;
      this.trail.push({ ...at, facing: this.facing, at: this.distance - i - 1 });
    }
  }
}
