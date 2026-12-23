import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FULL, gainAt, readLevel, USUAL } from '../src/game/logic/volume.ts';

test('turns from silent to full, and reads back only what makes sense', () => {
  assert.equal(gainAt(0), 0);
  assert.ok(gainAt(USUAL) < gainAt(FULL));
  for (const kept of [null, '', 'loud', '-1', '11', '2.5']) assert.equal(readLevel(kept), USUAL);
  assert.equal(readLevel('0'), 0);
  assert.equal(readLevel('10'), 10);
});
