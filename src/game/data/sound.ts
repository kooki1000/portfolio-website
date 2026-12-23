/* The town's sounds: short tones and puffs of hiss that the browser makes as they are heard. There
   are no audio files. The music is in music.ts. */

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
const note = (hz: number, length: number, volume: number, at = 0): Voice => ({
  wave: 'triangle',
  pitch: [[0, hz]],
  length,
  volume,
  at,
});

/** A tone that slides from one pitch to another. */
const slide = (
  wave: Voice['wave'],
  [from, to]: [number, number],
  length: number,
  volume: number,
  at = 0,
): Voice => ({
  wave,
  pitch: [
    [0, from],
    [length, to],
  ],
  length,
  volume,
  at,
});

/** A wind chime. The four say "ma" in the four Mandarin tones: level, rising, dipping, falling. */
const chime = (...pitch: [number, number][]): Voice[] => [
  { wave: 'triangle', pitch, length: 1.3, volume: 0.22 },
];

/** One hoof on the paving. */
const hoof = (at: number): Voice => slide('noise', [1100, 700], 0.07, 0.5, at);

export const SOUNDS = {
  /* About town. */
  talk: [{ wave: 'square', pitch: [[0, 560]], length: 0.045, volume: 0.06 }],
  door: [slide('sine', [230, 120], 0.14, 0.25), slide('noise', [700, 300], 0.12, 0.12, 0.05)],
  // The temple's bell, with the overtones that make it a bell and not a note.
  bell: [
    note(196, 2.6, 0.24),
    note(196 * 2.76, 1.6, 0.08),
    note(196 * 5.4, 0.7, 0.03),
    slide('sine', [120, 70], 0.2, 0.2),
  ],
  // The stamp comes down, and two notes ring after it.
  stamp: [
    slide('square', [180, 60], 0.2, 0.16),
    note(660, 0.2, 0.14, 0.16),
    note(990, 0.4, 0.14, 0.28),
  ],

  /* The secrets. */
  chime0: chime([0, 880], [1.1, 880]),
  chime1: chime([0, 620], [0.12, 620], [0.55, 990]),
  chime2: chime([0, 700], [0.35, 500], [0.75, 820]),
  chime3: chime([0, 1040], [0.45, 520]),
  // Told after whatever set it off has been heard.
  secret: [523, 659, 784, 1047].map((hz, i) => note(hz, 0.28, 0.11, 1 + i * 0.09)),
  twinkle: [note(1760, 0.18, 0.08), note(2349, 0.25, 0.07, 0.07)],
  // The bird goes under, and comes up with something bright.
  dive: [slide('noise', [1500, 300], 0.4, 0.35, 0.7), note(1319, 0.4, 0.07, 2.6)],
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
  ray: [392, 494, 587].map((hz, i) => note(hz, 1.6, 0.07, i * 0.18)),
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
  drop: [slide('sine', [330, 180], 0.1, 0.22)],
  join: [slide('triangle', [440, 660], 0.14, 0.18)],
  flight: [slide('triangle', [523, 1568], 0.9, 0.12), slide('sine', [262, 784], 0.9, 0.1)],
  spill: [slide('triangle', [440, 110], 0.7, 0.2)],
  strike: [slide('noise', [2400, 600], 0.22, 0.3), slide('sine', [900, 300], 0.16, 0.12)],
  burst: [slide('noise', [1700, 500], 0.18, 0.2), note(660, 0.09, 0.06)],
  cast: [slide('noise', [500, 2400], 0.2, 0.4)],
  plop: [slide('sine', [520, 160], 0.11, 0.22)],
  catch: [slide('triangle', [500, 880], 0.14, 0.16), note(988, 0.22, 0.13, 0.12)],
  tip: [slide('square', [200, 70], 0.4, 0.12), slide('noise', [900, 250], 0.4, 0.3, 0.05)],
  bank: [note(660, 0.14, 0.14), note(880, 0.24, 0.14, 0.09)],
  launch: [slide('noise', [300, 900], 0.5, 0.25), slide('sine', [300, 520], 0.45, 0.1)],
  tag: [note(1047, 0.2, 0.15)],
  // A round of any game has ended.
  done: [note(523, 0.2, 0.12, 0.3), note(392, 0.4, 0.12, 0.46)],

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
  pop: [slide('sine', [420, 760], 0.07, 0.14)],

  /* The festival. */
  firework: [slide('noise', [1900, 220], 0.6, 0.3), slide('sine', [110, 55], 0.3, 0.2)],
} as const satisfies Record<string, readonly Voice[]>;

export type SoundName = keyof typeof SOUNDS;
