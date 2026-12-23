import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SOUNDS, type Voice } from '../src/game/data/sound.ts';

const voices: [string, Voice][] = Object.entries(SOUNDS).flatMap(([name, parts]) =>
  parts.map((part): [string, Voice] => [name, part]),
);

test('every sound is short, quiet and in order', () => {
  for (const [name, { length, volume, pitch, at = 0 }] of voices) {
    assert.ok(length > 0 && at >= 0 && at + length <= 3.5, `${name} is too long`);
    assert.ok(volume > 0 && volume <= 0.5, `${name} is too loud`);
    let last = -1;
    for (const [time, hz] of pitch) {
      assert.ok(time > last && time <= length, `${name} has a pitch out of order`);
      assert.ok(hz >= 40 && hz <= 5000, `${name} is out of range`);
      last = time;
    }
  }
});

test('the four chimes follow the four Mandarin tones', () => {
  const heard = (name: 'chime0' | 'chime1' | 'chime2' | 'chime3') =>
    SOUNDS[name][0].pitch.map(([, hz]) => hz);
  const [first, last] = [(list: number[]) => list[0], (list: number[]) => list.at(-1)!];
  // Level, rising, dipping and falling.
  assert.equal(new Set(heard('chime0')).size, 1);
  assert.ok(last(heard('chime1')) > first(heard('chime1')));
  const dip = heard('chime2');
  assert.ok(Math.min(...dip) < first(dip) && Math.min(...dip) < last(dip));
  assert.ok(last(heard('chime3')) < first(heard('chime3')));
});
