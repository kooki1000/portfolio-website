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
  /** The secrets found, and the hidden lanterns touched. */
  secrets: string[];
  lanterns: string[];
  /** Whether the visitor has had the lantern festival. */
  festival: boolean;
}

const VERSION = 1;

const words = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((word) => typeof word === 'string');

export const writeSave = ({
  x,
  y,
  stamps,
  best,
  clock,
  time,
  secrets,
  lanterns,
  festival,
}: Saved) =>
  JSON.stringify({
    version: VERSION,
    x: Math.round(x),
    y: Math.round(y),
    stamps,
    best,
    clock: Math.round(clock),
    time,
    secrets,
    lanterns,
    festival,
  });

/** The saved visit, or null if there is none or it can't be read. */
export function readSave(text: string | null): Saved | null {
  try {
    // Visits saved before there were games have no scores, before the day passed no clock, before
    // the secrets none of those and before the festival no word of it.
    const saved = JSON.parse(text ?? 'null') ?? {};
    const { version, x, y, stamps, best = {}, clock = 0, time = 'auto' } = saved;
    const { secrets = [], lanterns = [], festival = false } = saved;
    if (version !== VERSION || !Number.isFinite(x) || !Number.isFinite(y)) return null;
    if (!words(stamps) || !words(secrets) || !words(lanterns)) return null;
    if (!best || typeof best !== 'object' || !Object.values(best).every(Number.isFinite))
      return null;
    if (!Number.isFinite(clock) || !MODES.includes(time)) return null;
    if (typeof festival !== 'boolean') return null;
    return { x, y, stamps, best, clock, time, secrets, lanterns, festival };
  } catch {
    return null;
  }
}
