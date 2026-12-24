/* The rules of Wish Lanterns: the wind, the flight of a lantern, the tags it catches and the score.
   The same seed hangs the same tags in the same wind. */
import { random } from './random.ts';

export interface Point {
  x: number;
  y: number;
}

export interface WishSettings {
  sky: { width: number; height: number };
  start: Point;
  lanterns: number;
  tags: number;
  goal: number;
  points: number;
  spare: number;
  reach: Point;
  pull: { min: number; max: number };
  power: number;
  drag: number;
  rise: number;
  wind: { parts: readonly number[]; min: number; max: number; blend: number };
  preview: number;
}

export interface Tag extends Point {
  caught: boolean;
}

export interface Flight extends Point {
  vx: number;
  vy: number;
  age: number;
  /** How many tags this lantern has caught. */
  caught: number;
}

/** The flight moves on by this much at a time, so that a pull always flies the same way. */
export const STEP = 1 / 60;

/** How far apart two tags hang at the least. */
const SPACING = 24;
/** A lantern still in the sky after this long is let go of. */
const LONGEST = 20;

/**
 * The lantern a pull lets go, or null if the pull is too short. It flies away from the pull, and
 * never starts downward.
 */
export function launch(settings: WishSettings, pull: Point): Flight | null {
  const length = Math.hypot(pull.x, pull.y);
  if (!(length >= settings.pull.min)) return null;
  const speed = (Math.min(length, settings.pull.max) / length) * settings.power;
  const { x, y } = settings.start;
  return { x, y, vx: -pull.x * speed, vy: Math.min(0, -pull.y * speed), age: 0, caught: 0 };
}

/** The wind at a height: one speed for each layer, turning smoothly from one into the next. */
export function windAt(settings: WishSettings, winds: readonly number[], y: number): number {
  const { parts, blend } = settings.wind;
  let speed = winds[0];
  parts.forEach((part, i) => {
    const into = Math.min(1, Math.max(0, (y - part) / blend + 0.5));
    speed += (winds[i + 1] - winds[i]) * into;
  });
  return speed;
}

/** Move a lantern on by one step. */
export function fly(settings: WishSettings, winds: readonly number[], lantern: Flight) {
  const { drag, rise } = settings;
  lantern.vx += (windAt(settings, winds, lantern.y) - lantern.vx) * drag * STEP;
  lantern.vy += (-rise - lantern.vy) * drag * STEP;
  lantern.x += lantern.vx * STEP;
  lantern.y += lantern.vy * STEP;
  lantern.age += STEP;
}

/** Whether a lantern has left the sky. */
export const gone = ({ sky }: WishSettings, { x, y, age }: Flight) =>
  y < -sky.height / 2 - 12 || Math.abs(x) > sky.width / 2 + 10 || age > LONGEST;

export const touches = ({ reach }: WishSettings, lantern: Point, tag: Point) =>
  ((lantern.x - tag.x) / reach.x) ** 2 + ((lantern.y - tag.y) / reach.y) ** 2 <= 1;

/** Where the dotted line runs: the first moments of the flight a pull would give. */
export function preview(settings: WishSettings, winds: readonly number[], pull: Point): Point[] {
  const lantern = launch(settings, pull);
  const points: Point[] = [];
  if (!lantern) return points;
  // A dot every seventh of a second or so.
  for (let step = 1; lantern.age < settings.preview && !gone(settings, lantern); step++) {
    fly(settings, winds, lantern);
    if (step % 8 === 0) points.push({ x: lantern.x, y: lantern.y });
  }
  return points;
}

function drawWinds(settings: WishSettings, draw: () => number): number[] {
  const { parts, min, max } = settings.wind;
  const layers = parts.length + 1;
  const signs: number[] = Array.from({ length: layers }, () => (draw() < 0.5 ? -1 : 1));
  // A sky that blows only one way leaves little to choose, so the middle layer turns about.
  if (signs.every((sign) => sign === signs[0])) signs[1] = -signs[1];
  return signs.map((sign, i) => {
    const speed = min + draw() * (max - min);
    return Math.round(sign * (i === layers - 1 ? speed / 2 : speed));
  });
}

/**
 * Hang the tags along flights that lanterns can really take, a few to each, so that every tag can
 * be reached and a good pull catches more than one.
 */
function hang(settings: WishSettings, winds: readonly number[], draw: () => number): Tag[] {
  const across = settings.sky.width / 2 - 14;
  const top = -settings.sky.height / 2 + 14;
  const bottom = settings.start.y - 30;
  const tags: Tag[] = [];
  for (let tries = 0; tries < 2000 && tags.length < settings.tags; tries++) {
    const angle = (draw() - 0.5) * Math.PI * 0.95;
    const length = 10 + draw() * (settings.pull.max - 10);
    const lantern = launch(settings, {
      x: Math.sin(angle) * length,
      y: Math.cos(angle) * length,
    })!;
    const places: Point[] = [];
    while (!gone(settings, lantern)) {
      fly(settings, winds, lantern);
      const { x, y } = lantern;
      if (Math.abs(x) <= across && y >= top && y <= bottom) places.push({ x, y });
    }
    for (let taken = 0; taken < 3 && places.length && tags.length < settings.tags; taken++) {
      const [place] = places.splice(Math.floor(draw() * places.length), 1);
      const at = { x: Math.round(place.x), y: Math.round(place.y), caught: false };
      if (tags.every((tag) => Math.hypot(tag.x - at.x, tag.y - at.y) >= SPACING)) tags.push(at);
    }
  }
  return tags;
}

/** How many notches a pull passes on its way to the longest that counts. */
export const NOTCHES = 3;

/** The notches a pull has passed, from 0 for one that has passed none. */
export function notches({ pull }: WishSettings, { x, y }: Point): number {
  return Math.min(NOTCHES, Math.floor((Math.hypot(x, y) / pull.max) * NOTCHES));
}

export class WishRules {
  /** The speed of each layer of wind, from the top. Positive blows to the right. */
  readonly winds: readonly number[];
  readonly tags: readonly Tag[];
  /** The lantern in the air. */
  flight: Flight | null = null;
  /** Lanterns not yet let go. */
  left: number;
  caught = 0;
  score = 0;
  private readonly settings: WishSettings;

  constructor(settings: WishSettings, seed: number) {
    this.settings = settings;
    const draw = random(seed);
    this.winds = drawWinds(settings, draw);
    this.tags = hang(settings, this.winds, draw);
    this.left = settings.lanterns;
  }

  private get cleared() {
    return this.caught === this.tags.length;
  }

  /** Whether a lantern waits to be let go. */
  get ready() {
    return !this.flight && this.left > 0 && !this.cleared;
  }

  /** The round ends when the last lantern is gone, or when there is nothing left to catch. */
  get over() {
    return !this.flight && (this.left === 0 || this.cleared);
  }

  /** Whether this round has caught enough for the stamp. */
  get stamped() {
    return this.caught >= this.settings.goal;
  }

  /** Let go of a lantern. Says whether one left. */
  release(pull: Point): boolean {
    if (!this.ready) return false;
    this.flight = launch(this.settings, pull);
    if (!this.flight) return false;
    this.left--;
    return true;
  }

  /** Move the lantern in the air on by one step. Says which tags it caught. */
  step(): Tag[] {
    const lantern = this.flight;
    if (!lantern) return [];
    fly(this.settings, this.winds, lantern);
    const caught = this.tags.filter(
      (tag) => !tag.caught && touches(this.settings, lantern, tag),
    ) as Tag[];
    for (const tag of caught) {
      tag.caught = true;
      this.caught++;
      this.score += this.settings.points * ++lantern.caught;
    }
    // Paid once, on the step that catches the last tag.
    if (caught.length && this.cleared) this.score += this.settings.spare * this.left;
    // Once the last tag is caught, the lantern still flies on out of the sky.
    if (gone(this.settings, lantern)) this.flight = null;
    return caught;
  }
}
