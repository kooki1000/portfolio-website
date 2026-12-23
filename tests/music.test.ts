import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BARS, CHORDS, INSTRUMENTS, STEPS_IN_BAR } from '../src/game/data/music.ts';
import { hzOf, LOOP, mixAt, notesBetween, readTune, SCORE, STEP } from '../src/game/logic/music.ts';

test('every bar is full, and its tune stays within five notes and two octaves', () => {
  BARS.forEach(({ tune }, i) => {
    const notes = readTune(tune);
    const steps = notes.reduce((sum, note) => sum + note.steps, 0);
    assert.equal(steps, STEPS_IN_BAR, `bar ${i + 1} has ${steps} steps`);
    for (const { name } of notes) {
      if (name) assert.match(name, /^(D|E|F#|A|B)[45]$/, `bar ${i + 1} has ${name}`);
    }
  });
});

test('pitches are told from their names', () => {
  assert.equal(hzOf('A4'), 440);
  assert.equal(hzOf('A3'), 220);
  assert.ok(Math.abs(hzOf('C#4') - 277.18) < 0.01);
  for (const { root, fifth, notes } of Object.values(CHORDS)) {
    for (const name of [root, fifth, ...notes]) assert.ok(hzOf(name) > 80, name);
  }
});

test('the loop is long enough not to wear thin, and ends where it began', () => {
  assert.equal(LOOP, 32 * STEPS_IN_BAR);
  assert.ok(LOOP * STEP > 60);
  for (const { at, steps, instrument } of SCORE) {
    assert.ok(at >= 0 && at + steps <= LOOP, `${instrument} at ${at} runs over`);
  }
});

test('hands each note over once, however the time is cut up, and goes round', () => {
  const heard: string[] = [];
  const key = (name: string, at: number, hz: number) => `${name} ${at} ${hz.toFixed(1)}`;
  // Uneven slices, as a timer gives, across two rounds.
  let from = 0;
  for (let i = 0; from < 2 * LOOP; i++) {
    const to = Math.min(2 * LOOP, from + [0.3, 1.7, 0.01, 5][i % 4]);
    for (const { note, at } of notesBetween(from, to))
      heard.push(key(note.instrument, at, note.hz));
    from = to;
  }
  const written = [0, LOOP].flatMap((round) =>
    SCORE.map((note) => key(note.instrument, round + note.at, note.hz)),
  );
  assert.deepEqual(heard.sort(), written.sort());
});

test('has drums by day only, and a music box by night', () => {
  const played = (band: 'day' | 'night') =>
    new Set(SCORE.filter((note) => note.band === band).map((note) => note.instrument));
  assert.deepEqual([...played('day')].sort(), ['bass', 'block', 'lead', 'pluck', 'shaker']);
  assert.deepEqual([...played('night')].sort(), ['lowBass', 'musicBox', 'pad']);
  for (const name of played('night')) assert.notEqual(INSTRUMENTS[name].wave, 'noise');
});

test('crosses from day to night, and is softer there', () => {
  assert.deepEqual(mixAt(0), { day: 1, night: 0 });
  const night = mixAt(1);
  assert.ok(Math.abs(night.day) < 1e-9);
  assert.ok(night.night < 0.7 && night.night > 0.5);
  const dusk = mixAt(0.5);
  assert.ok(dusk.day > 0.5 && dusk.night > 0.5);
  assert.deepEqual(mixAt(2), night);
});
