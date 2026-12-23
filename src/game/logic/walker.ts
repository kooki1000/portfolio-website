/* The visitor's character: walking by keys or along a route. */
import { step, type Ground, type Point } from './collision.ts';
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
  private ground!: Ground;
  private route!: (from: Point, to: Point) => Point[];

  constructor(ground: Ground, x: number, y: number, facing: Facing) {
    this.x = x;
    this.y = y;
    this.facing = facing;
    this.walkOn(ground);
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
}
