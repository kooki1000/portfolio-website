/* Plays the town's sounds with the Web Audio API. A browser lets a page make a sound only once the
   visitor has clicked or pressed a key, and one without the API simply stays silent. */
import { SOUNDS, type SoundName, type Voice } from '../data/sound.ts';
import { random } from '../logic/random.ts';

/** The same sound is not started again this soon, in seconds, so that a chain does not pile up. */
const APART = 0.04;
const MASTER = 0.8;

export interface Sound {
  readonly on: boolean;
  /** Switch sound on or off. Off cuts short whatever is being heard. */
  set(on: boolean): void;
  /** Play a sound, with every pitch multiplied by `pitch`. */
  play(name: SoundName, pitch?: number): void;
}

export function createSound(on: boolean): Sound {
  let audio: AudioContext | null = null;
  let out: GainNode | null = null;
  let hiss: AudioBuffer | null = null;
  const last = new Map<SoundName, number>();

  /** Whether the visitor has just clicked or pressed a key. Older browsers do not say. */
  const pressed = () => navigator.userActivation?.isActive ?? true;

  function wake() {
    if (!on || !pressed()) return;
    try {
      audio ??= new AudioContext();
      if (audio.state !== 'running') void audio.resume().catch(() => {});
    } catch {
      // No sound in this browser: the town still works.
    }
  }
  // Ahead of the page's own listeners, so that the first press is already heard.
  for (const type of ['pointerdown', 'pointerup', 'keydown']) {
    addEventListener(type, wake, { capture: true });
  }

  /** One second of hiss, the same on every visit. */
  function noise(context: AudioContext) {
    if (hiss) return hiss;
    hiss = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = hiss.getChannelData(0);
    const draw = random(7);
    for (let i = 0; i < data.length; i++) data[i] = draw() * 2 - 1;
    return hiss;
  }

  function voice(context: AudioContext, to: AudioNode, part: Voice, pitch: number) {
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
      buffer.buffer = noise(context);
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

  return {
    get on() {
      return on;
    },

    set(next) {
      on = next;
      if (on) {
        wake();
        return;
      }
      out?.disconnect();
      out = null;
    },

    play(name, pitch = 1) {
      // A context that is not running would hold every sound and let them all out at once.
      if (!on || !audio || (audio.state !== 'running' && !pressed())) return;
      const now = audio.currentTime;
      const before = last.get(name);
      if (before !== undefined && now - before < APART) return;
      last.set(name, now);
      try {
        if (!out) {
          out = audio.createGain();
          out.gain.value = MASTER;
          out.connect(audio.destination);
        }
        for (const part of SOUNDS[name]) voice(audio, out, part, pitch);
      } catch (error) {
        console.warn('Sound could not be played', error);
      }
    },
  };
}
