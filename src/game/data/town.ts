import json from './town.json';

/** The town plan written by tools/art/build.py. Positions are in art pixels. */
export interface Town {
  w: number;
  h: number;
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
}

export const TOWN = json as unknown as Town;
