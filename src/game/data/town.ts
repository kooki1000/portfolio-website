import type { Ground } from '../logic/collision.ts';
import type { Spot } from '../logic/spots.ts';
import json from './town.json';

/** The town plan written by tools/art/build.py. Positions are in art pixels. */
export interface Town extends Ground {
  /** Where the visitor arrives: [x, y] of the feet. */
  start: [number, number];
  boat: [number, number];
  /** Frames of the atlas: [x, y, width, height, anchor x, anchor y]. */
  sprites: Record<string, [number, number, number, number, number, number]>;
  /** Standing objects: [frame, x, y, depth]. */
  props: [string, number, number, number][];
  /** The four wind chimes: [x, y, depth]. */
  chimes: [number, number, number][];
  /** Townsfolk: [look, x, y, facing, key]. Facing: 0 down, 1 up, 2 left, 3 right. */
  folk: [string, number, number, number, string][];
  /** The looks in chars.png, in column order. */
  people: string[];
  /** People and things the visitor can use. */
  spots: (Spot & { verb: string })[];
  /** Name plates: [key of the name, x, y]. */
  plates: [string, number, number][];
  /** Where the map drops the visitor: [mini-game, key of the place's name, x, y]. */
  places: [string, string, number, number][];
}

export const TOWN = json as unknown as Town;
