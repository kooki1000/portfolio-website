/* Plays the town's sounds and its music with the Web Audio API. A browser lets a page make a sound
   only once the visitor has clicked or pressed a key, and one without the API simply stays silent. */
import { SOUNDS, type SoundName, type Voice } from '../data/sound.ts';
import { gainAt, type Levels, type Volume } from '../logic/volume.ts';
import { createMusic } from './music.ts';
import { hiss } from './noise.ts';

/** The same sound is not started again this soon, in seconds, so that a chain does not pile up. */
const APART = 0.04;

export interface Sound {
  readonly on: boolean;
  /** Whether the music is going. */
  readonly playing: boolean;
  /** How high the music and the effects are each turned. */
  readonly levels: Readonly<Levels>;
  /** Switch all sound on or off. Off cuts short whatever is being heard. */
  set(on: boolean): void;
  /** Turn the music or the effects up or down. At 0 it is silent. */
  setLevel(kind: Volume, level: number): void;
  /** Play a sound, with every pitch multiplied by `pitch`. */
  play(name: SoundName, pitch?: number): void;
  /** Start or stop the music, where what `hushed` goes by has changed. */
  tune(): void;
}

/** One tone or puff of hiss, started on the context's own clock. */
export function voice(context: BaseAudioContext, to: AudioNode, part: Voice, pitch = 1) {
  const start = context.currentTime + (part.at ?? 0);
  const end = start + part.length;
  const gain = context.createGain();
  // Up over a few milliseconds, so that it does not click, and then away.
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(part.volume, start + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.001, end);
  gain.connect(to);

  let source: AudioScheduledSourceNode;
  let frequency: AudioParam;
  if (part.wave === 'noise') {
    const buffer = context.createBufferSource();
    buffer.buffer = hiss(context);
    buffer.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    buffer.connect(filter).connect(gain);
    source = buffer;
    frequency = filter.frequency;
  } else {
    const tone = context.createOscillator();
    tone.type = part.wave;
    tone.connect(gain);
    source = tone;
    frequency = tone.frequency;
  }
  part.pitch.forEach(([at, hz], i) => {
    if (i) frequency.linearRampToValueAtTime(hz * pitch, start + at);
    else frequency.setValueAtTime(hz * pitch, start + at);
  });
  source.start(start);
  source.stop(end);
}

export function createSound(options: {
  on: boolean;
  levels: Levels;
  /** How dark it is, from 0 (afternoon) to 1 (night), which the music follows. */
  light(): number;
  /** Whether the town is out of sight for now, so that its music should wait. */
  hushed(): boolean;
}): Sound {
  let { on } = options;
  const levels = { ...options.levels };
  let audio: AudioContext | null = null;
  let out: GainNode | null = null;
  let band: GainNode | null = null;
  let music: ReturnType<typeof createMusic> | null = null;
  const last = new Map<SoundName, number>();

  /** The music goes while it can be heard: not switched off, not turned down, not on a hidden tab. */
  function tune() {
    if (!audio) return;
    const wanted =
      on && levels.music > 0 && !document.hidden && !options.hushed() && audio.state === 'running';
    try {
      if (wanted) {
        if (!band) {
          band = audio.createGain();
          band.gain.value = gainAt(levels.music);
          band.connect(audio.destination);
          music = createMusic(audio, band, options.light);
        }
        music!.start();
      } else music?.stop();
    } catch (error) {
      console.warn('Music could not be played', error);
    }
  }
  document.addEventListener('visibilitychange', tune);

  /** Whether the visitor has just clicked or pressed a key. Older browsers do not say. */
  const pressed = () => navigator.userActivation?.isActive ?? true;

  function wake() {
    if (!on || !pressed()) return;
    try {
      if (!audio) {
        audio = new AudioContext();
        // Waking takes a moment, and the music waits for it.
        audio.addEventListener('statechange', tune);
      }
      if (audio.state !== 'running') void audio.resume().catch(() => {});
    } catch {
      // No sound in this browser: the town still works.
    }
    tune();
  }
  // Ahead of the page's own listeners, so that the first press is already heard.
  for (const type of ['pointerdown', 'pointerup', 'keydown']) {
    addEventListener(type, wake, { capture: true });
  }

  return {
    get on() {
      return on;
    },

    get playing() {
      return !!music?.playing;
    },

    levels,

    set(next) {
      on = next;
      if (on) {
        wake();
        return;
      }
      out?.disconnect();
      out = null;
      tune();
    },

    setLevel(kind, level) {
      levels[kind] = level;
      const gain = kind === 'music' ? band : out;
      // Eased, so that dragging the slider does not crackle.
      if (gain && audio) gain.gain.setTargetAtTime(gainAt(level), audio.currentTime, 0.02);
      wake();
    },

    tune,

    play(name, pitch = 1) {
      // A context that is not running would hold every sound and let them all out at once.
      if (!on || !levels.effects || !audio || (audio.state !== 'running' && !pressed())) return;
      const now = audio.currentTime;
      const before = last.get(name);
      if (before !== undefined && now - before < APART) return;
      last.set(name, now);
      try {
        if (!out) {
          out = audio.createGain();
          out.gain.value = gainAt(levels.effects);
          out.connect(audio.destination);
        }
        for (const part of SOUNDS[name]) voice(audio, out, part, pitch);
      } catch (error) {
        console.warn('Sound could not be played', error);
      }
    },
  };
}
