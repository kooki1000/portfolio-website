/* What is kept between visits. */

export interface Saved {
  x: number;
  y: number;
  /** The mini-games whose stamp the visitor has. */
  stamps: string[];
}

const VERSION = 1;

export const writeSave = ({ x, y, stamps }: Saved) =>
  JSON.stringify({ version: VERSION, x: Math.round(x), y: Math.round(y), stamps });

/** The saved visit, or null if there is none or it can't be read. */
export function readSave(text: string | null): Saved | null {
  try {
    const { version, x, y, stamps } = JSON.parse(text ?? 'null') ?? {};
    if (version !== VERSION || !Number.isFinite(x) || !Number.isFinite(y)) return null;
    if (!Array.isArray(stamps) || !stamps.every((stamp) => typeof stamp === 'string')) return null;
    return { x, y, stamps };
  } catch {
    return null;
  }
}
