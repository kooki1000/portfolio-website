/* The opening: five short scenes, played in the town itself before a first visit, to say what the
   game is about. Positions are the middle of the view, in art pixels. */
import type { Point } from '../logic/collision.ts';

export const OPENING = [
  // Townsfolk hang lanterns over the main street, from west to east.
  { key: 'ready', seconds: 5.5, from: { x: 440, y: 298 }, to: { x: 640, y: 298 } },
  { key: 'shake', seconds: 3.8, from: { x: 590, y: 332 }, to: { x: 620, y: 352 } },
  // The Big Guest drops in beside the dumpling stalls.
  { key: 'arrive', seconds: 5.2, from: { x: 690, y: 372 }, to: { x: 690, y: 372 } },
  { key: 'stall', seconds: 6, from: { x: 738, y: 382 }, to: { x: 754, y: 382 } },
  // What feeding them will bring.
  { key: 'feed', seconds: 6, from: { x: 690, y: 356 }, to: { x: 650, y: 330 } },
] as const satisfies readonly { key: string; seconds: number; from: Point; to: Point }[];

/** The second of the 'arrive' scene at which the Big Guest lands. */
export const LANDING = 0.9;
/** How high above their place they are first seen, in art pixels. */
export const DROP = 240;

export type SceneKey = (typeof OPENING)[number]['key'];
