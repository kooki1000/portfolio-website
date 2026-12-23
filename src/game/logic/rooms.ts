/* The rules for the insides of buildings: the way in and out, what is there and what is said. */
import type { Room, RoomKey, RoomSpot } from '../data/rooms.ts';
import { hits, type Ground, type Point } from './collision.ts';
import { STAMPED, type Script } from './script.ts';
import type { Keys } from './walker.ts';

/** Feet this far down have gone through the doorway. */
export const OUTSIDE = 290;
/** Where the visitor comes in, and how far into the room they step. */
export const ARRIVE = { from: 282, to: 244 } as const;

/** What is said of something: the same at any time, or one thing by day and another by night. */
export type Spoken = readonly string[] | { day: readonly string[]; night: readonly string[] };

export interface RoomWords {
  name: string;
  /** What is said on coming in. */
  enter: { day: readonly string[]; night: readonly string[] };
  /** By the key of each spot. */
  lines: Record<string, Spoken>;
  /** The Great Lantern, with none to all four of its faces lit. */
  lantern?: readonly string[];
  /** The answers to the shopkeeper's question, which is asked by day. */
  answers?: readonly { label: string; reply: string }[];
}

/** The room a town spot leads into, if it is a door. */
export function roomAt(rooms: Record<RoomKey, Room>, spot: string): RoomKey | undefined {
  return (Object.keys(rooms) as RoomKey[]).find((key) =>
    rooms[key].doors.some(({ town }) => town === spot),
  );
}

const there = (when: string, dark: boolean) => when === 'both' || when === (dark ? 'night' : 'day');

export const spotsIn = (room: Room, dark: boolean): RoomSpot[] =>
  room.spots.filter(({ when }) => there(when, dark));

/** What can be walked on in a room, by day or by night. */
export const groundIn = ({ w, h, blocked }: Room, dark: boolean): Ground => ({
  w,
  h,
  blocked: blocked
    .filter(([, , , , when]) => there(when, dark))
    .map(([x, y, bw, bh]) => [x, y, bw, bh]),
});

/**
 * The nearest open ground to a point, for when something has turned up where the visitor stands, as
 * when night falls and the cats come in.
 */
export function openNear(ground: Ground, { x, y }: Point): Point {
  for (let out = 0; out <= 60; out++) {
    for (const [dx, dy] of [
      [0, out],
      [-out, 0],
      [out, 0],
      [0, -out],
    ]) {
      if (!hits(ground, x + dx, y + dy)) return { x: x + dx, y: y + dy };
    }
  }
  return { x, y };
}

/**
 * Whether the visitor is walking up into a door: holding up alone, stopped by the building and close
 * to where one stands to use the door.
 */
export function pushes(keys: Readonly<Keys>, walker: Point & { moving: boolean }, door: Point) {
  const up = keys.up && !keys.down && !keys.left && !keys.right;
  return (
    up && !walker.moving && Math.abs(walker.x - door.x) <= 9 && Math.abs(walker.y - door.y) <= 14
  );
}

/** The door of a room nearest to x: where a visitor walking out is going. */
export const doorBy = (room: Room, x: number) =>
  [...room.doors].sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0].town;

/** What is said on using something in a room. */
export function roomScript(
  words: RoomWords,
  key: string,
  { dark, stamps }: { dark: boolean; stamps: number },
): Script {
  if (key === 'lantern' && words.lantern) {
    return { lines: [words.lantern[Math.min(stamps, words.lantern.length - 1)]] };
  }
  const spoken = words.lines[key];
  if (!spoken) throw new Error(`Nothing to say for ${key} in ${words.name}`);
  const lines = 'day' in spoken ? spoken[dark ? 'night' : 'day'] : spoken;
  if (key !== 'keeper' || dark || !words.answers) return { lines };
  return {
    lines,
    choices: words.answers.map(({ label, reply }) => ({ label, lines: [reply] })),
  };
}

/** How many faces of the Great Lantern are lit: one for each game's stamp. */
export const litFaces = (stamps: ReadonlySet<string>) =>
  STAMPED.filter((game) => stamps.has(game)).length;

/**
 * Whether a picture or a light is there, with these stamps. Some come with a number of stamps, and a
 * face of the Great Lantern with its own game's, left to right.
 */
export function shows(
  { stamps: wanted, face }: { stamps?: number; face?: number },
  stamps: ReadonlySet<string>,
): boolean {
  if (wanted !== undefined) return litFaces(stamps) === wanted;
  // With all four the lantern is painted lit and floats up, so no faces are laid over it.
  if (face !== undefined) return litFaces(stamps) < STAMPED.length && stamps.has(STAMPED[face]);
  return true;
}

/**
 * The light on someone whose feet are at (x, y), as a colour to multiply them by: the room's air and
 * the lamps near them. `night` runs from 0, day, to 1.
 */
export function lightAt(
  lamps: Room['lamps'],
  air: { day: number[]; night: number[]; dayLamps: number },
  x: number,
  y: number,
  night: number,
): number {
  const rgb = [0, 1, 2].map((i) => air.day[i] + (air.night[i] - air.day[i]) * night);
  const strength = air.dayLamps + (1 - air.dayLamps) * night;
  for (const [lx, ly, rx, ry, ...colour] of lamps) {
    // Measured at the middle of the body, not at the feet.
    const near = Math.max(0, 1 - Math.hypot((x - lx) / rx, (y - 10 - ly) / ry));
    for (let i = 0; i < 3; i++) rgb[i] += colour[i]! * near * strength;
  }
  const [r, g, b] = rgb.map((value) => Math.min(255, Math.round(value)));
  return (r << 16) | (g << 8) | b;
}
