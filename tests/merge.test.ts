import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MERGE } from '../src/game/data/merge.ts';
import { MergeRules } from '../src/game/logic/merge.ts';

const rules = (seed = 7) => new MergeRules(MERGE, seed);
const hand = (game: MergeRules, count: number) => Array.from({ length: count }, () => game.take());

test('hands out the small sizes, the same ones for the same seed', () => {
  const sizes = hand(rules(), 200);
  assert.deepEqual(sizes, hand(rules(), 200));
  assert.notDeepEqual(sizes, hand(rules(8), 200));
  assert.deepEqual([...new Set(sizes)].sort(), [0, 1, 2]);
});

test('shows the lantern that comes next', () => {
  const game = rules();
  const next = game.next;
  game.take();
  assert.equal(game.current, next);
});

test('joins two alike into the next size and scores it', () => {
  const game = rules();
  assert.deepEqual(game.join(0, 0), { size: 1, flies: false });
  assert.deepEqual(game.join(1, 1), { size: 2, flies: false });
  assert.equal(game.score, MERGE.points[1] + MERGE.points[2]);
  assert.equal(game.join(1, 2), null);
});

test('sends a lantern of the top size into the sky', () => {
  const game = rules();
  assert.deepEqual(game.join(MERGE.top - 1, MERGE.top - 1), { size: MERGE.top, flies: true });
  assert.equal(game.join(MERGE.top, MERGE.top), null);
});

test('spills only when the pile stays above the line', () => {
  const game = rules();
  game.watch(MERGE.grace * 0.8, true);
  assert.equal(game.over, false);
  // Dropping below the line starts the count again.
  game.watch(0.1, false);
  assert.equal(game.danger, 0);
  game.watch(MERGE.grace * 0.8, true);
  assert.equal(game.over, false);
  game.watch(MERGE.grace * 0.3, true);
  assert.equal(game.over, true);
  assert.equal(game.join(0, 0), null);
});
