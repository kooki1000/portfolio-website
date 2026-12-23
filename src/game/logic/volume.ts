/* How high the music and the effects are turned: whole steps from silent to full. */

export type Volume = 'music' | 'effects';
export type Levels = Record<Volume, number>;

export const FULL = 10;
/** Where both sliders start. */
export const USUAL = 8;
/** What everything is multiplied by at the usual level, to leave room above it. */
const MASTER = 0.8;

/**
 * The gain for a level. Ears hear loudness by ratios, so it falls away faster than the slider does.
 */
export const gainAt = (level: number) => MASTER * (level / USUAL) ** 2;

/** A level as it was kept, or the usual one where nothing sensible was. */
export function readLevel(kept: string | null): number {
  const level = Number(kept ?? USUAL);
  return kept !== '' && Number.isInteger(level) && level >= 0 && level <= FULL ? level : USUAL;
}
