/* Notes by name, and the scale the town's music is in, which its effects keep to so that they sit
   inside the music instead of clashing with it. */

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** The pitch of a note written as 'A4' or 'F#3', with A4 at 440 Hz. */
export function hzOf(name: string): number {
  const [, letter, sharp, octave] = name.match(/^([A-G])(#?)(\d)$/)!;
  const fromA4 = SEMITONES[letter] + (sharp ? 1 : 0) - SEMITONES.A + (Number(octave) - 4) * 12;
  return 440 * 2 ** (fromA4 / 12);
}

/** D major pentatonic, which the music's tune is in. */
const SCALE = ['D', 'E', 'F#', 'A', 'B'];

/**
 * What to multiply a sound on the note `from` by, to move it `steps` notes up that scale. `from` has
 * to be on the scale itself.
 */
export function climb(from: string, steps: number): number {
  const [, step, octave] = from.match(/^([A-G]#?)(\d)$/)!;
  const at = SCALE.indexOf(step) + steps;
  const name = SCALE[((at % SCALE.length) + SCALE.length) % SCALE.length];
  // Octaves turn at C, and the scale begins at D, so a whole turn of it is a whole octave.
  return hzOf(`${name}${Number(octave) + Math.floor(at / SCALE.length)}`) / hzOf(from);
}
