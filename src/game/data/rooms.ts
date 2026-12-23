import type { Spot } from '../logic/spots.ts';
import json from './rooms.json';

export type RoomKey = 'temple' | 'inn' | 'shop' | 'teahouse' | 'farmhouse' | 'workshop';

/** Some things are there only by day, or only by night. */
export type When = 'both' | 'day' | 'night';

/** A picture on a room's sheet, and where it goes: [sheet x, sheet y, width, height, x, y]. */
export type Frame = [number, number, number, number, number, number];

export interface Layer {
  name: string;
  /** Where its foot is, which decides who stands in front. */
  depth: number;
  day?: Frame;
  night?: Frame;
  /** A shaft of light, which only brightens what is under it. */
  screen?: boolean;
  /** Shown only with this many stamps. */
  stamps?: number;
  /** A face of the Great Lantern, shown once that game's stamp is won and until all four are. */
  face?: number;
  /** How far it floats up when the visitor comes in. */
  rise?: number;
}

export type RoomSpot = Spot & { verb: string; when: When };

export interface Room {
  w: number;
  h: number;
  /** The town spots that lead in, and the x of the door that each one opens. */
  doors: { town: string; x: number }[];
  spots: RoomSpot[];
  layers: Layer[];
  /** Solid areas: [x, y, width, height, when]. */
  blocked: [number, number, number, number, When][];
  /**
   * Halos over lamps and flames: [x, y, radius, rgb, strength by day, strength by night], and the
   * number of stamps for one that comes only with that many.
   */
  glows: [number, number, number, string, number, number, number?][];
  /** Pools of lamp light: [x, y, half width, half height, red, green, blue, stamps?]. */
  lamps: [number, number, number, number, number, number, number, number?][];
}

/** Written by tools/art/rooms.py, so don't edit it by hand. */
export const ROOMS = json.rooms as unknown as Record<RoomKey, Room>;
/** The colour indoors by day and by night, and how much of each lamp shows by day. */
export const AIR = json.air as { day: number[]; night: number[]; dayLamps: number };
