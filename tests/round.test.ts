import assert from 'node:assert/strict';
import { test } from 'node:test';
import { roundTune } from '../src/game/logic/round.ts';

test('a round ends with a tune that says how it went', () => {
  // A first round has no best to beat.
  assert.equal(roundTune({ score: 4, best: 0, met: false }), 'done');
  assert.equal(roundTune({ score: 4, best: 4, met: false }), 'done');
  assert.equal(roundTune({ score: 5, best: 4, met: false }), 'cheer');
  assert.equal(roundTune({ score: 3, best: 9, met: true }), 'cheer');
  assert.equal(roundTune({ score: 36, best: 0, met: true, cleared: true }), 'grand');
});
