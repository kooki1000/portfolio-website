/* Turns the written music into the notes each band plays, and finds what falls due. */
import {
  BARS,
  CHORDS,
  SOFTER_AT_NIGHT,
  STEPS_IN_BAR,
  TEMPO,
  type Bar,
  type InstrumentName,
} from '../data/music.ts';

export type Band = 'day' | 'night';

export interface Note {
  band: Band;
  instrument: InstrumentName;
  /** Steps from the start of the loop, and how many it lasts. */
  at: number;
  steps: number;
  hz: number;
}

/** Seconds in a step. */
export const STEP = 60 / TEMPO / 2;
/** Steps in the whole loop. */
export const LOOP = BARS.length * STEPS_IN_BAR;

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** The pitch of a note written as 'A4' or 'F#3', with A4 at 440 Hz. */
export function hzOf(name: string): number {
  const [, letter, sharp, octave] = name.match(/^([A-G])(#?)(\d)$/)!;
  const fromA4 = SEMITONES[letter] + (sharp ? 1 : 0) - SEMITONES.A + (Number(octave) - 4) * 12;
  return 440 * 2 ** (fromA4 / 12);
}

/** A bar's tune as its notes, each with its place in the bar. A rest has no pitch. */
export function readTune(tune: string): { at: number; steps: number; name: string | null }[] {
  let at = 0;
  return tune.split(' ').map((written) => {
    const [name, length = '1'] = written.split(':');
    const note = { at, steps: Number(length), name: name === '-' ? null : name };
    at += note.steps;
    return note;
  });
}

/** Everything the two bands play in one bar, counted from the start of the loop. */
function arrange({ chords, tune }: Bar, start: number): Note[] {
  const notes: Note[] = [];
  const add = (band: Band, instrument: InstrumentName, at: number, steps: number, hz: number) =>
    notes.push({ band, instrument, at: start + at, steps, hz });

  for (const { at, steps, name } of readTune(tune)) {
    if (!name) continue;
    add('day', 'lead', at, steps, hzOf(name));
    add('night', 'musicBox', at, steps, hzOf(name));
  }

  const share = STEPS_IN_BAR / chords.length;
  chords.forEach((key, i) => {
    const from = i * share;
    const { root, fifth, notes: chord } = CHORDS[key];
    if (share === STEPS_IN_BAR) {
      add('day', 'bass', from, 3, hzOf(root));
      add('day', 'bass', from + 4, 3, hzOf(fifth));
    } else add('day', 'bass', from, 3, hzOf(root));
    add('night', 'lowBass', from, share, hzOf(root));
    for (const name of chord) add('night', 'pad', from, share, hzOf(name));
    // Two plucks after each strong beat.
    for (let beat = from; beat < from + share; beat += 4) {
      add('day', 'pluck', beat + 2, 1, hzOf(chord[1]));
      add('day', 'pluck', beat + 3, 1, hzOf(chord[2]));
    }
  });

  for (let at = 1; at < STEPS_IN_BAR; at += 2) add('day', 'shaker', at, 0.25, 0);
  add('day', 'block', 4, 0.25, 880);
  return notes;
}

/** The whole loop, in the order it is played. */
export const SCORE: readonly Note[] = BARS.flatMap((bar, i) => arrange(bar, i * STEPS_IN_BAR)).sort(
  (a, b) => a.at - b.at,
);

/**
 * The notes that start from `from` up to but not at `to`, both in steps since the music began, with
 * the loop going round as often as it takes.
 */
export function notesBetween(from: number, to: number): { note: Note; at: number }[] {
  const due: { note: Note; at: number }[] = [];
  for (let round = Math.floor(from / LOOP) * LOOP; round < to; round += LOOP) {
    for (const note of SCORE) {
      const at = round + note.at;
      if (at >= from && at < to) due.push({ note, at });
    }
  }
  return due;
}

/**
 * How loud each band is in a light from 0 (afternoon) to 1 (night). The two keep the same strength
 * between them as they cross, and all of it is softer by night.
 */
export function mixAt(light: number): Record<Band, number> {
  const night = Math.min(1, Math.max(0, light));
  const softness = 1 - SOFTER_AT_NIGHT * night;
  return {
    day: Math.cos((night * Math.PI) / 2) * softness,
    night: Math.sin((night * Math.PI) / 2) * softness,
  };
}
