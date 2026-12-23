/* What is kept between visits. */

export interface Saved {
  x: number;
  y: number;
  /** The mini-games whose stamp the visitor has. */
  stamps: string[];
  /** The highest score in each mini-game played. */
  best: Record<string, number>;
}

const VERSION = 1;

export const writeSave = ({ x, y, stamps, best }: Saved) =>
  JSON.stringify({ version: VERSION, x: Math.round(x), y: Math.round(y), stamps, best });

/** The saved visit, or null if there is none or it can't be read. */
export function readSave(text: string | null): Saved | null {
  try {
    // Visits saved before there were games have no scores.
    const { version, x, y, stamps, best = {} } = JSON.parse(text ?? 'null') ?? {};
    if (version !== VERSION || !Number.isFinite(x) || !Number.isFinite(y)) return null;
    if (!Array.isArray(stamps) || !stamps.every((stamp) => typeof stamp === 'string')) return null;
    if (!best || typeof best !== 'object' || !Object.values(best).every(Number.isFinite))
      return null;
    return { x, y, stamps, best };
  } catch {
    return null;
  }
}
