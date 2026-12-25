import assert from 'node:assert/strict';
import { test } from 'node:test';
import { takeOver } from '../src/game/logic/words.ts';

test('writes another language into the same objects, which parts of the game hold on to', () => {
  const words = { play: 'Play', festival: { captions: { skip: 'Skip' } }, arrival: ['Hello'] };
  const { captions } = words.festival;
  takeOver(words, {
    play: 'あそぶ',
    festival: { captions: { skip: 'とばす' } },
    arrival: ['こんにちは'],
  });
  assert.equal(words.play, 'あそぶ');
  assert.equal(captions.skip, 'とばす');
  assert.deepEqual(words.arrival, ['こんにちは']);
});
