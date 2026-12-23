/* Hiss, for the sounds and the music's shaker. */
import { random } from '../logic/random.ts';

const made = new WeakMap<BaseAudioContext, AudioBuffer>();

/** One second of hiss, the same on every visit. */
export function hiss(context: BaseAudioContext): AudioBuffer {
  let buffer = made.get(context);
  if (!buffer) {
    buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = buffer.getChannelData(0);
    const draw = random(7);
    for (let i = 0; i < data.length; i++) data[i] = draw() * 2 - 1;
    made.set(context, buffer);
  }
  return buffer;
}
