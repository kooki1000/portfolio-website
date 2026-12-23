/* The festival day: afternoon, evening, then night, where it stays. */
import { DAY } from '../data/day.ts';

/** `auto` follows the clock. The visitor can hold the town at day or at night instead. */
export type Mode = 'auto' | 'day' | 'night';
export type Part = 'afternoon' | 'evening' | 'night';

export const MODES: readonly Mode[] = ['auto', 'day', 'night'];

/** The light that stands for each part of the day where it is not to fade. */
const HELD: Record<Part, number> = { afternoon: 0, evening: 0.5, night: 1 };

export const nextMode = (mode: Mode) => MODES[(MODES.indexOf(mode) + 1) % MODES.length];

/** The part of the day at so many seconds into it. */
export const partAt = (seconds: number): Part =>
  seconds >= DAY.night ? 'night' : seconds >= DAY.evening ? 'evening' : 'afternoon';

export class Day {
  /** Seconds of the day gone by. */
  clock: number;
  mode: Mode;
  /** How far the light on the town has got: 0 is afternoon, 1 is night. */
  level: number;

  constructor(clock = 0, mode: Mode = 'auto') {
    this.clock = Math.min(DAY.end, Math.max(0, clock));
    this.mode = mode;
    this.level = this.goal;
  }

  /** Where the light is heading. */
  get goal() {
    if (this.mode === 'day') return 0;
    return this.mode === 'night' ? 1 : this.clock / DAY.end;
  }

  /** The part of the day on screen. */
  get part() {
    return partAt(this.level * DAY.end);
  }

  pass(seconds: number) {
    this.clock = Math.min(DAY.end, this.clock + seconds);
  }

  /** Bring the light toward where it is heading, no faster than it fades. */
  follow(seconds: number, atOnce = false) {
    const step = atOnce ? 1 : seconds / DAY.fade;
    this.level += Math.max(-step, Math.min(step, this.goal - this.level));
  }

  /**
   * The light to draw. With motion reduced it keeps to one for each part of the day, and changes as
   * the part does, so that it is never seen to fade.
   */
  shown(still: boolean) {
    return still ? HELD[this.part] : this.level;
  }

  /** On to the next of auto, day and night. */
  cycle() {
    this.mode = nextMode(this.mode);
  }

  /** Whether it looks more like night than day. */
  get dark() {
    return this.level >= 0.5;
  }

  /**
   * The temple bell turns day into night and night into day. Where the clock would show the same
   * by itself, the town goes back to following it.
   */
  ring() {
    const night = !this.dark;
    this.mode = night === this.clock >= DAY.end / 2 ? 'auto' : night ? 'night' : 'day';
  }
}
