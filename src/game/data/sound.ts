/* The town's sounds: short tones and puffs of hiss that the browser makes as they are heard. There
   are no audio files. The music is in music.ts.

   Whatever has a pitch is on a note of the music's scale, so that it sits inside the music. The
   volumes are set so that what a game says is about as loud as the music, and what repeats quickly
   a little under it. Noise loses much of its strength to its filter, so its numbers are higher. */
import { hzOf } from '../logic/pitch.ts';

export interface Voice {
  /** The shape of a tone, or 'noise' for hiss. */
  wave: OscillatorType | 'noise';
  /**
   * [seconds into the voice, Hz]: the pitch slides from each to the next. For noise it is the middle
   * of what is let through.
   */
  pitch: readonly (readonly [number, number])[];
  /** How long it takes to die away, in seconds. */
  length: number;
  /** From 0 to 1. */
  volume: number;
  /** Seconds after the sound begins. */
  at?: number;
}

/** A tone that holds its pitch. */
const note = (name: string, length: number, volume: number, at = 0): Voice => ({
  wave: 'triangle',
  pitch: [[0, hzOf(name)]],
  length,
  volume,
  at,
});

/** A tone that slides from one pitch to another. */
const slide = (
  wave: Voice['wave'],
  [from, to]: [number | string, number | string],
  length: number,
  volume: number,
  at = 0,
): Voice => ({
  wave,
  pitch: [
    [0, typeof from === 'string' ? hzOf(from) : from],
    [length, typeof to === 'string' ? hzOf(to) : to],
  ],
  length,
  volume,
  at,
});

/** A wind chime. The four say "ma" in the four Mandarin tones: level, rising, dipping, falling. */
const chime = (...pitch: [number, string][]): Voice[] => [
  {
    wave: 'triangle',
    pitch: pitch.map(([at, name]) => [at, hzOf(name)]),
    length: 1.3,
    volume: 0.22,
  },
];

/** One hoof on the paving. */
const hoof = (at: number): Voice => slide('noise', [1100, 700], 0.07, 0.5, at);

export const SOUNDS = {
  /* About town. */
  talk: [{ wave: 'square', pitch: [[0, hzOf('B4')]], length: 0.045, volume: 0.1 }],
  door: [slide('sine', [230, 120], 0.14, 0.25), slide('noise', [700, 300], 0.12, 0.12, 0.05)],
  // The temple's bell, with the overtones that make it a bell and not a note.
  bell: [
    note('G3', 2.6, 0.24),
    slide('triangle', [196 * 2.76, 196 * 2.76], 1.6, 0.08),
    slide('triangle', [196 * 5.4, 196 * 5.4], 0.7, 0.03),
    slide('sine', [120, 70], 0.2, 0.2),
  ],
  // The stamp comes down, and two notes ring after it.
  stamp: [
    slide('square', [180, 60], 0.2, 0.16),
    note('E5', 0.2, 0.14, 0.16),
    note('B5', 0.4, 0.14, 0.28),
  ],

  /* The secrets. */
  chime0: chime([0, 'A5'], [1.1, 'A5']),
  chime1: chime([0, 'D5'], [0.12, 'D5'], [0.55, 'B5']),
  chime2: chime([0, 'F#5'], [0.35, 'B4'], [0.75, 'A5']),
  chime3: chime([0, 'D6'], [0.45, 'D5']),
  // Told after whatever set it off has been heard.
  secret: ['D5', 'F#5', 'A5', 'D6'].map((name, i) => note(name, 0.28, 0.17, 1 + i * 0.09)),
  twinkle: [note('A6', 0.18, 0.12), note('D7', 0.25, 0.11, 0.07)],
  // The bird goes under, and comes up with something bright.
  dive: [slide('noise', [1500, 300], 0.4, 0.35, 0.7), note('E6', 0.4, 0.07, 2.6)],
  horse: [0.5, 0.62, 0.86, 0.98, 1.22, 1.34, 1.58, 1.7].map(hoof),
  whale: [
    {
      wave: 'sine',
      pitch: [
        [0, 130],
        [0.9, 185],
        [2.4, 85],
      ],
      length: 2.4,
      volume: 0.2,
    } as Voice,
  ],
  rocket: [slide('sawtooth', [220, 1500], 0.8, 0.05), slide('noise', [500, 3200], 0.8, 0.25)],
  ray: ['G4', 'B4', 'D5'].map((name, i) => note(name, 1.6, 0.07, i * 0.18)),
  argue: [330, 420, 300, 450].map((hz, i): Voice => ({
    wave: 'square',
    pitch: [
      [0, hz],
      [0.09, hz * 1.18],
    ],
    length: 0.1,
    volume: 0.05,
    at: i * 0.13,
  })),

  /* The mini-games. */
  drop: [slide('sine', ['E4', 'F#3'], 0.1, 0.3)],
  // Sizes climb the scale from here.
  join: [slide('triangle', ['A4', 'E5'], 0.14, 0.3)],
  flight: [slide('triangle', ['D5', 'A6'], 0.9, 0.12), slide('sine', ['D4', 'A5'], 0.9, 0.1)],
  spill: [slide('triangle', ['A4', 'A2'], 0.7, 0.2)],
  strike: [slide('noise', [2400, 600], 0.22, 0.38), slide('sine', ['A5', 'D4'], 0.16, 0.15)],
  // One for every shell, so it stays under the music.
  burst: [slide('noise', [1700, 500], 0.18, 0.34), note('E5', 0.09, 0.1)],
  cast: [slide('noise', [500, 2400], 0.24, 0.5), slide('sine', ['D4', 'D5'], 0.2, 0.13)],
  plop: [slide('sine', [520, 160], 0.11, 0.29)],
  catch: [slide('triangle', ['B4', 'A5'], 0.14, 0.27), note('B5', 0.22, 0.22, 0.12)],
  tip: [slide('square', [200, 70], 0.4, 0.12), slide('noise', [900, 250], 0.4, 0.3, 0.05)],
  bank: [note('E5', 0.14, 0.23), note('A5', 0.24, 0.23, 0.09)],
  launch: [slide('noise', [300, 900], 0.5, 0.35), slide('sine', ['D4', 'D5'], 0.45, 0.14)],
  tag: [note('D6', 0.2, 0.23)],
  // Two knocks while Lantern Merge's pile stands over the line.
  warn: [
    slide('triangle', ['E4', 'D4'], 0.09, 0.3),
    slide('triangle', ['E4', 'D4'], 0.09, 0.3, 0.13),
  ],
  // Greedy Koi's turtle grows crosser.
  huff: [
    slide('triangle', ['A3', 'D3'], 0.22, 0.3),
    slide('triangle', ['F#3', 'D3'], 0.3, 0.26, 0.18),
  ],
  // The string of a wish lantern drawn a notch further.
  stretch: [note('D4', 0.07, 0.2)],
  // A round of any game has ended: plainly, well, or with nothing left to get.
  done: [note('D5', 0.2, 0.19, 0.3), note('A4', 0.4, 0.19, 0.46)],
  cheer: [
    note('F#5', 0.14, 0.19, 0.35),
    note('A5', 0.14, 0.19, 0.47),
    note('B5', 0.18, 0.19, 0.59),
    note('D6', 0.45, 0.19, 0.75),
  ],
  // It waits for the stamp's two notes, then runs up to a chord.
  grand: [
    ...['D5', 'F#5', 'A5', 'D6'].map((name, i) => note(name, 0.22, 0.18, 0.55 + i * 0.12)),
    ...['A5', 'D6', 'F#6'].map((name) => note(name, 0.9, 0.1, 1.15)),
  ],

  /* The opening. */
  rumble: [slide('noise', [130, 60], 1.6, 0.5), slide('sine', [62, 40], 1.6, 0.4)],
  thud: [slide('sine', [95, 40], 0.5, 0.5), slide('noise', [420, 90], 0.4, 0.5)],
  // A very hungry stomach.
  growl: [
    {
      wave: 'sawtooth',
      pitch: [
        [0, 82],
        [0.22, 128],
        [0.4, 74],
        [0.62, 112],
        [0.95, 58],
      ],
      length: 1,
      volume: 0.12,
    } as Voice,
  ],
  pop: [slide('sine', ['A4', 'F#5'], 0.07, 0.21)],

  // The stall's last ring is over, and the guest, still hungry, nods off.
  yawn: [
    {
      wave: 'triangle',
      pitch: [
        [0, hzOf('E4')],
        [0.35, hzOf('A4')],
        [1.3, hzOf('D3')],
      ],
      length: 1.4,
      volume: 0.25,
    } as Voice,
  ],

  /* The festival. */
  firework: [slide('noise', [1900, 220], 0.6, 0.3), slide('sine', [110, 55], 0.3, 0.2)],
} as const satisfies Record<string, readonly Voice[]>;

export type SoundName = keyof typeof SOUNDS;
