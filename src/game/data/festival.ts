/* The lantern festival: how long its show lasts, where the view looks and where things are put.
   Positions are in art pixels. */

/** A place to look at: the middle of the view. Null is wherever the visitor stands. */
export type Stop = readonly [number, number] | null;

export const FESTIVAL = {
  /** Seconds in town, with all four stamps, before the show begins. */
  wait: 0.9,
  /** Seconds the view takes to travel from one place to the next. */
  glide: 1.1,
  /** The show, in order: the line said, where the view is and how long it stays. */
  show: [
    { key: 'begin', at: null, seconds: 2.8 },
    { key: 'wish', at: [220, 150], seconds: 3.2 },
    { key: 'merge', at: [576, 190], seconds: 3.2 },
    { key: 'spark', at: [930, 150], seconds: 3.2 },
    { key: 'koi', at: [820, 590], seconds: 3.2 },
    { key: 'finale', at: [576, 320], seconds: 4.4 },
  ],
} as const satisfies {
  wait: number;
  glide: number;
  show: readonly { key: string; at: Stop; seconds: number }[];
};

export type ShowKey = (typeof FESTIVAL.show)[number]['key'];

/** Garlands of lanterns over the main street, each between two poles: [from x, to x]. */
export const GARLANDS: readonly (readonly [number, number])[] = [
  [96, 208],
  [320, 432],
  [640, 752],
  [816, 928],
  [952, 1048],
];
/** Where the garlands' poles stand, and how high they are. */
export const POLE = { y: 316, height: 38 };
/** Lanterns on the posts of the red bridge: [x, y]. */
export const BRIDGE_LANTERNS: readonly (readonly [number, number])[] = [
  [555, 444],
  [597, 444],
  [555, 480],
  [597, 480],
  [555, 517],
  [597, 517],
];

/** Stretches of the river, as x, where a floating lantern is under a bridge, the jetty or the boat. */
export const HIDDEN_WATER: readonly (readonly [number, number])[] = [
  [216, 308],
  [545, 608],
  [938, 1052],
];

/** A festival-goer: a townsperson's look in other colours. Facing: 0 down, 1 up, 2 left, 3 right. */
export interface Guest {
  base: 'wisher' | 'auntie' | 'uncle';
  hair: string;
  shirt: string;
  pants: string;
  /** Where they start. One who strolls walks between `x` and `to`; the others stand and look. */
  x: number;
  y: number;
  to?: number;
  facing?: number;
}

export const GUESTS: readonly Guest[] = [
  { base: 'wisher', hair: '#2a1c30', shirt: '#3c8c9c', pants: '#2c4c6c', x: 130, y: 338, to: 420 },
  { base: 'auntie', hair: '#3a2430', shirt: '#4c9c6c', pants: '#2c5c4c', x: 396, y: 346, to: 130 },
  { base: 'uncle', hair: '#5a3a28', shirt: '#8c58a8', pants: '#4a3464', x: 470, y: 330, to: 690 },
  { base: 'wisher', hair: '#6a4028', shirt: '#e8a838', pants: '#7c4c30', x: 700, y: 342, to: 500 },
  { base: 'uncle', hair: '#242030', shirt: '#c85858', pants: '#44304c', x: 660, y: 326, to: 990 },
  { base: 'wisher', hair: '#2a1c30', shirt: '#e8e0f0', pants: '#5c6cac', x: 960, y: 348, to: 760 },
  {
    base: 'auntie',
    hair: '#2c2434',
    shirt: '#5c6cc0',
    pants: '#34346c',
    x: 512,
    y: 262,
    facing: 1,
  },
  {
    base: 'wisher',
    hair: '#48302c',
    shirt: '#d87040',
    pants: '#5a3444',
    x: 532,
    y: 270,
    facing: 1,
  },
  { base: 'uncle', hair: '#c8c0d8', shirt: '#587858', pants: '#3c4c3c', x: 640, y: 278, facing: 1 },
  {
    base: 'auntie',
    hair: '#40282c',
    shirt: '#d86890',
    pants: '#5a3a6c',
    x: 978,
    y: 552,
    facing: 1,
  },
];
