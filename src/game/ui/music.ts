/* Plays the town's music with the Web Audio API, a little ahead of time, so that a busy moment on
   the page does not make it stumble. */
import { INSTRUMENTS, STEPS_IN_BAR, type Instrument } from '../data/music.ts';
import { mixAt, notesBetween, STEP, type Note } from '../logic/music.ts';
import { hiss } from './noise.ts';

/** How far ahead notes are handed to the browser, and how often, in seconds. */
const AHEAD = 0.4;
const EVERY = 0.1;
/** Seconds to come in, and to go. */
const RISE = 1.2;
const FALL = 0.25;
/** The echo: so many steps later, this much of it again, and so on. */
const ECHO = { steps: 3, again: 0.25, tone: 1800 };

/** One note on its instrument, at a time on the audio clock. */
function sound(audio: BaseAudioContext, to: AudioNode, note: Note, when: number) {
  const instrument: Instrument = INSTRUMENTS[note.instrument];
  const { wave, volume, attack, hold, release, tone, ring } = instrument;
  const length = note.steps * STEP;
  const off = when + Math.max(length, attack);
  const end = off + release;

  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.linearRampToValueAtTime(volume, when + attack);
  gain.gain.exponentialRampToValueAtTime(volume * hold, off);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  gain.connect(to);

  const start = (source: AudioScheduledSourceNode) => {
    source.start(when);
    source.stop(end);
  };
  const filtered = (type: BiquadFilterType, hz: number) => {
    const filter = audio.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = hz;
    filter.connect(gain);
    return filter;
  };

  if (wave === 'noise') {
    const source = audio.createBufferSource();
    source.buffer = hiss(audio);
    source.loop = true;
    source.connect(filtered('highpass', tone ?? 0));
    start(source);
    return;
  }
  const source = audio.createOscillator();
  source.type = wave;
  source.frequency.value = note.hz;
  source.connect(tone ? filtered('lowpass', tone) : gain);
  start(source);
  if (ring) {
    const partial = audio.createOscillator();
    const quieter = audio.createGain();
    partial.frequency.value = note.hz * ring.times;
    quieter.gain.value = ring.volume;
    partial.connect(quieter).connect(gain);
    start(partial);
  }
}

/** The two bands and their echo, mixed into `to`. */
export function createBands(audio: BaseAudioContext, to: AudioNode) {
  const master = audio.createGain();
  master.connect(to);
  const bands = { day: audio.createGain(), night: audio.createGain() };
  const echoes = { day: audio.createGain(), night: audio.createGain() };
  for (const band of ['day', 'night'] as const) {
    bands[band].connect(master);
    const delay = audio.createDelay(2);
    delay.delayTime.value = ECHO.steps * STEP;
    const dull = audio.createBiquadFilter();
    dull.type = 'lowpass';
    dull.frequency.value = ECHO.tone;
    const again = audio.createGain();
    again.gain.value = ECHO.again;
    echoes[band].connect(delay).connect(dull).connect(again).connect(bands[band]);
    again.connect(delay);
  }

  return {
    play(note: Note, when: number) {
      const { echo }: Instrument = INSTRUMENTS[note.instrument];
      if (!echo) {
        sound(audio, bands[note.band], note, when);
        return;
      }
      // Heard now, and sent to the echo as well.
      const both = audio.createGain();
      both.connect(bands[note.band]);
      both.connect(echoes[note.band]);
      sound(audio, both, note, when);
    },
    /** Set the bands for the light on the town. */
    mix(light: number, atOnce = false) {
      const to = mixAt(light);
      for (const band of ['day', 'night'] as const) {
        if (atOnce) bands[band].gain.value = to[band];
        else bands[band].gain.setTargetAtTime(to[band], audio.currentTime, 0.3);
      }
    },
    /** Come in from silence. */
    rise() {
      master.gain.setValueAtTime(0, audio.currentTime);
      master.gain.linearRampToValueAtTime(1, audio.currentTime + RISE);
    },
    /** Go quiet, and let go of everything. */
    end() {
      master.gain.cancelScheduledValues(audio.currentTime);
      master.gain.setValueAtTime(master.gain.value, audio.currentTime);
      master.gain.linearRampToValueAtTime(0, audio.currentTime + FALL);
      setTimeout(() => master.disconnect(), FALL * 1000 + 50);
    },
  };
}

/** The loop, which can be stopped and then taken up again from the bar it had got to. */
export function createMusic(audio: AudioContext, to: AudioNode, light: () => number) {
  let bands: ReturnType<typeof createBands> | null = null;
  let timer: ReturnType<typeof setInterval> | undefined;
  /** When the loop's first step was, or would have been. */
  let origin = 0;
  /** The step up to which notes have been handed over. */
  let next = 0;

  function hand() {
    const now = (audio.currentTime - origin) / STEP;
    // What is already past is left out, and not played all at once.
    const from = Math.max(next, now);
    next = now + AHEAD / STEP;
    if (next <= from) return;
    for (const { note, at } of notesBetween(from, next)) bands!.play(note, origin + at * STEP);
    bands!.mix(light());
  }

  return {
    get playing() {
      return !!bands;
    },
    start() {
      if (bands) return;
      bands = createBands(audio, to);
      bands.mix(light(), true);
      bands.rise();
      next -= next % STEPS_IN_BAR;
      origin = audio.currentTime + EVERY - next * STEP;
      hand();
      timer = setInterval(hand, EVERY * 1000);
    },
    stop() {
      clearInterval(timer);
      bands?.end();
      bands = null;
    },
  };
}
