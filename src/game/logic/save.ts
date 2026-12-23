/* What is kept between visits. */
import { MODES, type Mode } from './day.ts';

export interface Saved {
  x: number;
  y: number;
  /** The mini-games whose stamp the visitor has. */
  stamps: string[];
  /** The highest score in each mini-game played. */
  best: Record<string, number>;
  /** Seconds into the festival day, and whether the visitor holds it at day or night. */
  clock: number;
  time: Mode;
}

const VERSION = 1;

export const writeSave = ({ x, y, stamps, best, clock, time }: Saved) =>
  JSON.stringify({
    version: VERSION,
    x: Math.round(x),
    y: Math.round(y),
    stamps,
    best,
    clock: Math.round(clock),
    time,
  });

/** The saved visit, or null if there is none or it can't be read. */
export function readSave(text: string | null): Saved | null {
  try {
    // Visits saved before there were games have no scores, and before the day passed no clock.
    const saved = JSON.parse(text ?? 'null') ?? {};
    const { version, x, y, stamps, best = {}, clock = 0, time = 'auto' } = saved;
    if (version !== VERSION || !Number.isFinite(x) || !Number.isFinite(y)) return null;
    if (!Array.isArray(stamps) || !stamps.every((stamp) => typeof stamp === 'string')) return null;
    if (!best || typeof best !== 'object' || !Object.values(best).every(Number.isFinite))
      return null;
    if (!Number.isFinite(clock) || !MODES.includes(time)) return null;
    return { x, y, stamps, best, clock, time };
  } catch {
    return null;
  }
}
