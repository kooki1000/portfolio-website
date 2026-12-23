import assert from 'node:assert/strict';
import test from 'node:test';
import town from '../src/game/data/town.json' with { type: 'json' };
import { byPond, HIDDEN, PAIR, SECRETS, Secrets, shineOf } from '../src/game/logic/secrets.ts';

const kinds = (pieces: { kind: string }[]) => pieces.map(({ kind }) => kind);

test('finds each of the seven in its own way', () => {
  const secrets = new Secrets();
  assert.deepEqual(kinds(secrets.use('boat')), ['dive']);
  secrets.use('cats');
  // Only the third chime calls the horse.
  assert.deepEqual(kinds(secrets.use('chime0')), ['swing']);
  assert.ok(!secrets.found.has('chimes'));
  assert.deepEqual(kinds(secrets.use('chime2')), ['swing', 'horse']);
  secrets.argue();
  for (let click = 1; click < 3; click++) {
    assert.deepEqual(kinds(secrets.use('star')), ['twinkle']);
    assert.ok(!secrets.found.has('star'));
  }
  assert.deepEqual(kinds(secrets.use('star')), ['twinkle', 'rocket']);
  assert.deepEqual(kinds(secrets.use('lanternA')), []);
  assert.deepEqual(kinds(secrets.use('lanternA')), []);
  assert.deepEqual(kinds(secrets.use('lanternB')), ['ray']);
  // The light sweeps once.
  assert.deepEqual(kinds(secrets.use('lanternB')), []);
  assert.deepEqual(kinds(secrets.wait(5, true, true)), ['whale']);
  assert.deepEqual([...secrets.found].sort(), [...SECRETS].sort());
});

test('keeps a hidden lantern dim until both have been touched', () => {
  assert.equal(shineOf('lanternA', new Set()), 'hidden');
  assert.equal(shineOf('lanternA', new Set(['lanternA'])), 'touched');
  assert.equal(shineOf('lanternB', new Set(['lanternA'])), 'hidden');
  // Then the two light up together.
  const both = new Set([...HIDDEN, PAIR]);
  for (const key of HIDDEN) assert.equal(shineOf(key, both), 'found');
});

test('brings the whale past someone who keeps still by the pond, once each time', () => {
  const secrets = new Secrets();
  assert.deepEqual(secrets.wait(4, true, true), []);
  // A step starts the count again.
  secrets.wait(0.1, false, true);
  assert.deepEqual(secrets.wait(4, true, true), []);
  assert.deepEqual(kinds(secrets.wait(1, true, true)), ['whale']);
  assert.deepEqual(secrets.wait(20, true, true), []);
  secrets.wait(0.1, false, true);
  assert.deepEqual(secrets.wait(20, true, false), []);
});

test('knows the pond’s bank from the rest of the town', () => {
  const fisher = town.spots.find((s) => s.key === 'koi')!;
  const star = town.spots.find((s) => s.key === 'star')!;
  assert.ok(byPond(fisher, town.pond));
  assert.ok(byPond(star, town.pond));
  assert.ok(!byPond({ x: town.start[0], y: town.start[1] }, town.pond));
});

test('remembers what was found, and only what it knows', () => {
  const secrets = new Secrets(['cats', 'gold'], ['lanternA', 'elsewhere']);
  assert.deepEqual([...secrets.found], ['cats']);
  assert.deepEqual([...secrets.lanterns], ['lanternA']);
  assert.deepEqual(kinds(secrets.use('lanternB')), ['ray']);
  for (const key of HIDDEN)
    assert.ok(
      town.spots.some((s) => s.key === key),
      key,
    );
});
