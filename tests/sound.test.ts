import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SOUNDS, type SoundName, type Voice } from '../src/game/data/sound.ts';
import { climb, hzOf } from '../src/game/logic/pitch.ts';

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

/** How far a pitch is from the nearest note of D major, in cents. */
function offKey(hz: number) {
  const scale = ['D', 'E', 'F#', 'G', 'A', 'B', 'C#'];
  const notes = [1, 2, 3, 4, 5, 6, 7, 8].flatMap((octave) =>
    scale.map((n) => hzOf(`${n}${octave}`)),
  );
  return Math.min(...notes.map((note) => Math.abs(1200 * Math.log2(hz / note))));
}

test("what rings a note keeps to the music's key", () => {
  const tuned: SoundName[] = [
    'talk',
    'secret',
    'twinkle',
    'ray',
    'chime0',
    'chime1',
    'chime2',
    'chime3',
    'join',
    'flight',
    'catch',
    'bank',
    'tag',
    'done',
    'cheer',
    'grand',
    'warn',
    'huff',
    'stretch',
    'yawn',
  ];
  for (const name of tuned) {
    for (const { wave, pitch } of SOUNDS[name]) {
      if (wave === 'noise') continue;
      for (const [, hz] of pitch) assert.ok(offKey(hz) < 1, `${name} is off key at ${hz} Hz`);
    }
  }
});

test('a climbing sound stays on the scale', () => {
  for (const from of ['A4', 'E5', 'D6']) {
    for (let steps = -5; steps <= 12; steps++) {
      const hz = hzOf(from) * climb(from, steps);
      assert.ok(offKey(hz) < 1, `${steps} steps from ${from} is off key`);
    }
  }
  assert.equal(climb('D5', 0), 1);
  assert.ok(Math.abs(climb('D5', 5) - 2) < 1e-9, 'five steps are an octave');
});

test('the sounds that climb keep to the key all the way up', () => {
  // The note each one climbs from, and the furthest the games take it.
  const climbing: [SoundName, string, number][] = [
    ['join', 'A4', 3],
    ['burst', 'E5', 5],
    ['tag', 'D6', 7],
    ['huff', 'A3', 2],
    ['stretch', 'D4', 4],
    ['pop', 'A4', 12],
  ];
  for (const [name, from, most] of climbing) {
    for (let steps = 0; steps <= most; steps++) {
      for (const { wave, pitch } of SOUNDS[name]) {
        if (wave === 'noise') continue;
        for (const [, hz] of pitch) {
          const climbed = hz * climb(from, steps);
          assert.ok(offKey(climbed) < 1, `${name} is off key ${steps} steps up`);
        }
      }
    }
  }
});
