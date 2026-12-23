import assert from 'node:assert/strict';
import test from 'node:test';
import { FESTIVAL, GARLANDS, GUESTS } from '../src/game/data/festival.ts';
import town from '../src/game/data/town.json' with { type: 'json' };
import {
  Festival,
  partAtSecond,
  SHOW_SECONDS,
  showFor,
  startOf,
  viewAt,
} from '../src/game/logic/festival.ts';

const visitor = { x: 100, y: 500 };

test('keeps the show short enough for a brief visit', () => {
  assert.ok(SHOW_SECONDS <= 22, `${SHOW_SECONDS} seconds`);
  // Long enough at every stop to arrive and read the line.
  for (const { key, seconds } of FESTIVAL.show) assert.ok(seconds >= FESTIVAL.glide + 1.5, key);
});

test('visits its parts in order and stays on the last', () => {
  assert.equal(partAtSecond(0).key, 'begin');
  for (const { key } of FESTIVAL.show) assert.equal(partAtSecond(startOf(key)).key, key);
  assert.equal(partAtSecond(SHOW_SECONDS + 5).key, 'finale');
});

test('glides from place to place, or cuts for a visitor who wants less motion', () => {
  const [street, hill] = FESTIVAL.show.map(({ at: [x, y] }) => ({ x, y }));
  const wish = startOf('wish');
  // It sets out from the visitor to the main street.
  assert.deepEqual(viewAt(0, visitor, false), visitor);
  assert.deepEqual(viewAt(FESTIVAL.glide, visitor, false), street);
  assert.deepEqual(viewAt(wish, visitor, false), street);
  const half = viewAt(wish + FESTIVAL.glide / 2, visitor, false);
  assert.ok(half.x < street.x && half.x > hill.x);
  assert.deepEqual(viewAt(wish + FESTIVAL.glide, visitor, false), hill);
  assert.deepEqual(viewAt(0, visitor, true), street);
  assert.deepEqual(viewAt(wish, visitor, true), hill);
});

test('begins once the town has been in view for a moment, and only once', () => {
  const festival = new Festival();
  assert.ok(!festival.due(FESTIVAL.wait / 2, true));
  // Something came up, so the wait starts again.
  assert.ok(!festival.due(1, false));
  assert.ok(!festival.due(FESTIVAL.wait / 2, true));
  assert.ok(festival.due(FESTIVAL.wait, true));
  festival.start('auto');
  assert.ok(festival.running && festival.on && !festival.seen);
  assert.ok(!festival.due(60, true), 'not while it runs');
  assert.ok(!festival.advance(SHOW_SECONDS - 1));
  assert.ok(festival.advance(1));
  festival.end();
  assert.ok(festival.seen && festival.on && !festival.running);
  assert.ok(!festival.due(60, true), 'not again by itself');
});

test('can be played again, and brings the view back to the visitor afterwards', () => {
  const festival = new Festival(true);
  assert.ok(festival.on);
  assert.deepEqual(festival.view(visitor, false), visitor);
  festival.start('day');
  festival.advance(startOf('spark') + FESTIVAL.glide);
  const there = festival.view(visitor, false);
  assert.notDeepEqual(there, visitor);
  assert.equal(festival.choice, 'day');
  assert.equal(festival.end(), 'day', 'the choice of time is given back');
  assert.equal(festival.choice, null);
  assert.deepEqual(festival.view(visitor, false), there);
  festival.advance(FESTIVAL.glide);
  assert.deepEqual(festival.view(visitor, false), visitor);
});

test('keeps what it puts into the town within the town', () => {
  for (const [from, to] of GARLANDS) assert.ok(from >= 0 && from < to && to <= town.w);
  for (const { base, x, y, to = x } of GUESTS) {
    assert.ok(town.people.includes(base));
    assert.ok(Math.min(x, to) > 0 && Math.max(x, to) < town.w && y > 0 && y < town.h);
  }
});

test('shows the part of each game played, between the opening and the finale', () => {
  const keys = (played: string[]) => showFor((game) => played.includes(game)).map(({ key }) => key);
  assert.deepEqual(keys([]), ['begin', 'finale']);
  assert.deepEqual(keys(['koi', 'wish']), ['begin', 'wish', 'koi', 'finale']);
  assert.deepEqual(
    keys(['merge', 'spark', 'koi', 'wish']),
    FESTIVAL.show.map(({ key }) => key),
  );
});

test('runs a shorter show to its own length, leaving out the other parts', () => {
  const show = showFor((game) => game === 'koi');
  const length = show.reduce((sum, { seconds }) => sum + seconds, 0);
  assert.equal(startOf('wish', show), Infinity);
  assert.equal(partAtSecond(startOf('koi', show), show).key, 'koi');
  assert.equal(partAtSecond(length + 5, show).key, 'finale');
  const festival = new Festival();
  festival.start('auto', show);
  assert.ok(!festival.advance(length - 1));
  assert.ok(festival.advance(1));
});
