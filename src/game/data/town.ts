import type { Ground } from '../logic/collision.ts';
import type { Spot } from '../logic/spots.ts';
import json from './town.json';

/** The town plan written by tools/art/build.py. Positions are in art pixels. */
export interface Town extends Ground {
  /** Where the forest round the town begins: [left, top, right, bottom]. */
  edge: [number, number, number, number];
  /** Where the visitor arrives: [x, y] of the feet. */
  start: [number, number];
  boat: [number, number];
  /** The Big Guest: where their feet are, and their pictures in guest.png. */
  guest: {
    x: number;
    y: number;
    /** The size of one face, and the point of it that stands on the ground. */
    w: number;
    h: number;
    anchor: [number, number];
    /** The faces, from left to right. */
    faces: string[];
    /** The thought of a dumpling: [x, y, width, height]. */
    bubble: [number, number, number, number];
  };
  /** The pond: [x, y, half its width, half its height], from its middle. */
  pond: [number, number, number, number];
  /** Frames of the atlas: [x, y, width, height, anchor x, anchor y]. */
  sprites: Record<string, [number, number, number, number, number, number]>;
  /** Standing objects: [frame, x, y, depth]. */
  props: [string, number, number, number][];
  /** What lights the town after dark: [kind of light, x, y]. */
  lights: [string, number, number][];
  /** Glass and doorways that stay bright after dark: [x, y, width, height]. */
  windows: [number, number, number, number][];
  /** Whole things that stay bright after dark: [frame, x, y]. */
  glowing: [string, number, number][];
  /** Hanging lanterns: [x, y, the mini-game whose stamp lights them]. */
  strings: [number, number, string][];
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
