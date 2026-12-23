/* The town's music: an original loop of 32 bars, written here as notes and played by the browser, so
   there is no audio file. It has one tune and two bands. By day a soft square wave carries it over
   a walking bass, plucked chords and a shaker. By night a music box takes it over held chords, with
   no drums. src/game/ui/music.ts plays them and fades from one to the other with the light. */

/** Beats a minute. A step is an eighth note, half a beat. */
export const TEMPO = 88;
export const STEPS_IN_BAR = 8;

export interface Chord {
  /** The bass's two notes. */
  root: string;
  fifth: string;
  /** The notes above, lowest first. */
  notes: readonly [string, string, string];
}

export const CHORDS = {
  D: { root: 'D3', fifth: 'A2', notes: ['D4', 'F#4', 'A4'] },
  Bm: { root: 'B2', fifth: 'F#3', notes: ['B3', 'D4', 'F#4'] },
  G: { root: 'G2', fifth: 'D3', notes: ['G3', 'B3', 'D4'] },
  A: { root: 'A2', fifth: 'E3', notes: ['A3', 'C#4', 'E4'] },
  'F#m': { root: 'F#2', fifth: 'C#3', notes: ['F#3', 'A3', 'C#4'] },
} as const satisfies Record<string, Chord>;

export interface Bar {
  /** One chord, or two that share the bar. */
  chords: readonly (keyof typeof CHORDS)[];
  /** The tune: each note with its length in steps (one if not said), and '-' for a rest. */
  tune: string;
}

const bar = (chords: Bar['chords'], tune: string): Bar => ({ chords, tune });

/* The first eight bars, of which six come round three times. */
const OPENING = [
  bar(['D'], 'A4:2 F#4 A4 B4:2 A4:2'),
  bar(['Bm'], 'D5:3 B4 F#4:4'),
  bar(['G'], 'B4:2 A4 B4 D5:2 E5:2'),
  bar(['A'], 'E5:6 -:2'),
  bar(['D'], 'F#5:2 E5 D5 E5:2 D5:2'),
  bar(['Bm'], 'B4:3 D5 B4:2 A4:2'),
];

export const BARS: readonly Bar[] = [
  ...OPENING,
  bar(['G', 'A'], 'B4:2 A4:2 E4:2 F#4:2'),
  bar(['D'], 'D4:6 -:2'),

  /* Again, ending higher. */
  ...OPENING.slice(0, 3),
  bar(['A'], 'E5:4 -:2 A4 B4'),
  ...OPENING.slice(4),
  bar(['G', 'A'], 'B4:2 D5:2 E5:2 F#5:2'),
  bar(['D'], 'D5:6 -:2'),

  /* The middle. */
  bar(['G'], 'D5:4 B4:2 D5:2'),
  bar(['A'], 'E5:4 A4:4'),
  bar(['F#m'], 'F#5:3 E5 F#5:2 A5:2'),
  bar(['Bm'], 'F#5:6 -:2'),
  bar(['G'], 'E5:2 D5:2 B4:2 D5:2'),
  bar(['A'], 'E5:3 D5 B4:2 A4:2'),
  bar(['Bm'], 'D5:2 B4:2 F#4:2 B4:2'),
  bar(['A'], 'A4:6 -:2'),

  /* The first part once more, coming to rest before it starts over. */
  ...OPENING,
  bar(['G', 'A'], 'B4:2 A4:2 F#4:2 E4:2'),
  bar(['D'], 'D4:4 -:4'),
];

export interface Instrument {
  /** The shape of the tone, or 'noise' for hiss. */
  wave: OscillatorType | 'noise';
  /** From 0 to 1. */
  volume: number;
  /** Seconds to come up. */
  attack: number;
  /** How much of the volume is left when the note ends. */
  hold: number;
  /** Seconds to die away after the note. */
  release: number;
  /** Takes the edge off: nothing above about this many Hz. For hiss, nothing below it. */
  tone?: number;
  /** A second, quieter tone at this many times the pitch, which makes a bell of a note. */
  ring?: { times: number; volume: number };
  /** Whether it is heard again, more faintly, a moment later. */
  echo?: boolean;
}

export const INSTRUMENTS = {
  /* By day. */
  lead: {
    wave: 'square',
    volume: 0.065,
    attack: 0.015,
    hold: 0.55,
    release: 0.09,
    tone: 2200,
    echo: true,
  },
  bass: { wave: 'triangle', volume: 0.12, attack: 0.01, hold: 0.5, release: 0.08 },
  pluck: { wave: 'triangle', volume: 0.05, attack: 0.004, hold: 0.15, release: 0.12 },
  shaker: { wave: 'noise', volume: 0.03, attack: 0.004, hold: 0.2, release: 0.02, tone: 6000 },
  block: { wave: 'sine', volume: 0.05, attack: 0.002, hold: 0.1, release: 0.04 },

  /* By night. */
  musicBox: {
    wave: 'sine',
    volume: 0.11,
    attack: 0.006,
    hold: 0.25,
    release: 1.1,
    ring: { times: 3, volume: 0.12 },
    echo: true,
  },
  pad: { wave: 'triangle', volume: 0.022, attack: 0.6, hold: 0.9, release: 0.9, tone: 900 },
  lowBass: { wave: 'sine', volume: 0.085, attack: 0.08, hold: 0.6, release: 0.5 },
} as const satisfies Record<string, Instrument>;

export type InstrumentName = keyof typeof INSTRUMENTS;

/** How much quieter the music is at night than by day, from 0 to 1. */
export const SOFTER_AT_NIGHT = 0.35;
