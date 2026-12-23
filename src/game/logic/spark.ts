/* The rules of One-Spark Fireworks: shells drift about the sky, the visitor strikes one spark, and
   every burst sets off the shells it touches. */
import { random } from './random.ts';

export interface SparkSettings {
  sky: { width: number; height: number };
  shells: number;
  goal: number;
  speed: readonly number[];
  body: number;
  spark: number;
  burst: number;
  grow: number;
  hold: number;
  fade: number;
}

/** How many colours the shells come in. */
export const COLOURS = 5;

/* Positions are from the top left of the sky. */

export interface Shell {
  x: number;
  y: number;
  vx: number;
  vy: number;
  colour: number;
  lit: boolean;
}

export interface Burst {
  x: number;
  y: number;
  colour: number;
  /** How far it reaches once open. */
  reach: number;
  /** Seconds since it went off. */
  age: number;
}

export class SparkRules {
  readonly shells: Shell[];
  bursts: Burst[] = [];
  /** How many shells have gone off. */
  lit = 0;
  /** Whether the spark is still to be struck, the sky is alight, or the round has ended. */
  phase: 'ready' | 'burning' | 'done' = 'ready';
  private readonly settings: SparkSettings;

  constructor(settings: SparkSettings, seed: number) {
    this.settings = settings;
    const draw = random(seed);
    const { sky, body, speed } = settings;
    const between = (low: number, high: number) => low + draw() * (high - low);
    // One shell to each part of a loose grid, so that a round never starts all in one corner.
    const columns = Math.ceil(Math.sqrt((settings.shells * sky.width) / sky.height));
    const rows = Math.ceil(settings.shells / columns);
    const cells = Array.from({ length: columns * rows }, (_, i) => i);
    this.shells = Array.from({ length: settings.shells }, (_, i) => {
      const cell = cells.splice(Math.floor(draw() * cells.length), 1)[0];
      const across = (sky.width - 2 * body) / columns;
      const down = (sky.height - 2 * body) / rows;
      const heading = draw() * Math.PI * 2;
      const pace = between(speed[0], speed[1]);
      return {
        x: body + ((cell % columns) + draw()) * across,
        y: body + (Math.floor(cell / columns) + draw()) * down,
        vx: Math.cos(heading) * pace,
        vy: Math.sin(heading) * pace,
        colour: i % COLOURS,
        lit: false,
      };
    });
  }

  get won() {
    return this.lit >= this.settings.goal;
  }

  /** Strike the one spark at (x, y). Says false if it has been struck already, or misses the sky. */
  strike(x: number, y: number): boolean {
    const { sky, spark } = this.settings;
    if (this.phase !== 'ready' || x < 0 || y < 0 || x > sky.width || y > sky.height) return false;
    this.phase = 'burning';
    this.bursts.push({ x, y, colour: 0, reach: spark, age: 0 });
    return true;
  }

  /** How far a burst reaches now. It is nothing once the burst is fading. */
  reachOf({ age, reach }: Burst): number {
    const { grow, hold } = this.settings;
    if (age > grow + hold) return 0;
    return reach * Math.min(1, age / grow);
  }

  /** Time passes. */
  step(seconds: number) {
    this.drift(seconds);
    if (this.phase !== 'burning') return;
    const { grow, hold, fade, body, burst: reach } = this.settings;
    for (const burst of this.bursts) burst.age += seconds;
    const caught: Burst[] = [];
    for (const shell of this.shells) {
      if (shell.lit) continue;
      const touched = this.bursts.some((burst) => {
        const near = this.reachOf(burst);
        return near > 0 && Math.hypot(shell.x - burst.x, shell.y - burst.y) <= near + body;
      });
      if (!touched) continue;
      shell.lit = true;
      this.lit++;
      caught.push({ x: shell.x, y: shell.y, colour: shell.colour, reach, age: 0 });
    }
    this.bursts = this.bursts.filter((burst) => burst.age < grow + hold + fade).concat(caught);
    if (this.bursts.length === 0) this.phase = 'done';
  }

  /** Shells that have not gone off drift on, and turn back at the edges of the sky. */
  private drift(seconds: number) {
    const { sky, body } = this.settings;
    for (const shell of this.shells) {
      if (shell.lit) continue;
      shell.x += shell.vx * seconds;
      shell.y += shell.vy * seconds;
      if (shell.x < body || shell.x > sky.width - body) {
        shell.vx = -shell.vx;
        shell.x = Math.min(Math.max(shell.x, body), sky.width - body);
      }
      if (shell.y < body || shell.y > sky.height - body) {
        shell.vy = -shell.vy;
        shell.y = Math.min(Math.max(shell.y, body), sky.height - body);
      }
    }
  }
}

/** A box on the screen: left, top, right and bottom. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Where the top left of the sky goes on a screen of this size, in art pixels: in the middle, moved
 * no further than it must to stay clear of the score on the left and the menu on the top right.
 */
export function placeSky(
  screen: { width: number; height: number },
  sky: { width: number; height: number },
  score: Box,
  menu: Box,
) {
  const gap = 4;
  const within = (value: number, room: number) => Math.min(Math.max(value, 0), Math.max(room, 0));
  const middle = Math.floor((screen.width - sky.width) / 2);
  const x = within(Math.max(middle, Math.ceil(score.right) + gap), screen.width - sky.width - gap);
  let y = Math.floor((screen.height - sky.height) / 2) + 6;
  if (x + sky.width > menu.left) y = Math.max(y, Math.ceil(menu.bottom) + gap);
  return { x, y: within(y, screen.height - sky.height - gap) };
}
