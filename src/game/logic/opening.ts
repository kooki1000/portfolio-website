/* Which scene of the opening is on, how far into it that is, and where the view looks. */
import { DROP, LANDING, OPENING, type SceneKey } from '../data/opening.ts';
import type { Point } from './collision.ts';

/** A press this soon after a scene begins does nothing, so that a double click shows every one. */
const SETTLE = 0.3;
/** How long night takes to fall in the last scene. */
const NIGHTFALL = 1.4;

export class Opening {
  /** Seconds into the scene that is on, or null when the opening is not running. */
  time: number | null = null;
  index = 0;

  get running() {
    return this.time !== null;
  }

  get scene() {
    return OPENING[this.index].key;
  }

  start() {
    this.index = 0;
    this.time = 0;
  }

  /** Move on by this long. True if the opening has just run out. */
  advance(seconds: number) {
    if (this.time === null) return false;
    this.time += seconds;
    if (this.time < OPENING[this.index].seconds) return false;
    return this.turn();
  }

  /** Go on to the next scene at the visitor's asking. True if that ended the opening. */
  next() {
    if (this.time === null || this.time < SETTLE) return false;
    return this.turn();
  }

  skip() {
    this.time = null;
  }

  private turn() {
    if (this.index === OPENING.length - 1) {
      this.time = null;
      return true;
    }
    this.index++;
    this.time = 0;
    return false;
  }

  /** The middle of the view: it drifts across the scene, or holds still when `calm`. */
  view(calm: boolean): Point {
    const { from, to, seconds } = OPENING[this.index];
    const k = calm ? 1 : Math.min(1, (this.time ?? 0) / seconds);
    const eased = k * k * (3 - 2 * k);
    return { x: from.x + (to.x - from.x) * eased, y: from.y + (to.y - from.y) * eased };
  }

  /** How dark it is: the afternoon, until night falls on the festival in the last scene. */
  level(calm: boolean) {
    if (this.scene !== 'feed') return 0;
    return calm ? 1 : Math.min(1, (this.time ?? 0) / NIGHTFALL);
  }
}

/** How far the ground throws the view off its place at this second of a scene, in art pixels. */
export function quakeAt(scene: SceneKey, time: number, calm: boolean): Point {
  let force = 0;
  if (scene === 'shake' && time > 0.4) force = Math.min(1, (time - 0.4) / 0.8) * 2.4;
  const since = time - LANDING;
  if (scene === 'arrive' && since >= 0 && since < 0.7) force = 6 * (1 - since / 0.7);
  if (calm || !force) return { x: 0, y: 0 };
  return { x: Math.round(Math.sin(time * 61) * force), y: Math.round(Math.cos(time * 47) * force) };
}

/** How far the Big Guest still has to fall at this second of the 'arrive' scene. */
export function heightAt(time: number, calm: boolean) {
  if (calm || time >= LANDING) return 0;
  return Math.round(DROP * (1 - (time / LANDING) ** 2));
}
