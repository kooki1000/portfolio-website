import assert from 'node:assert/strict';
import test from 'node:test';
import { FESTIVAL, GARLANDS, GUESTS } from '../src/game/data/festival.ts';
import town from '../src/game/data/town.json' with { type: 'json' };
import {
  Festival,
  partAtSecond,
  SHOW_SECONDS,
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
  const wish = startOf('wish');
  const [x, y] = FESTIVAL.show[1].at!;
  assert.deepEqual(viewAt(0, visitor, false), visitor);
  assert.deepEqual(viewAt(wish, visitor, false), visitor);
  const half = viewAt(wish + FESTIVAL.glide / 2, visitor, false);
  assert.ok(half.x > visitor.x && half.x < x);
  assert.deepEqual(viewAt(wish + FESTIVAL.glide, visitor, false), { x, y });
  assert.deepEqual(viewAt(wish, visitor, true), { x, y });
});

test('begins once the town has been in view for a moment, and only once', () => {
  const festival = new Festival();
  assert.ok(!festival.due(FESTIVAL.wait / 2, true));
  // Something came up, so the wait starts again.
  assert.ok(!festival.due(1, false));
  assert.ok(!festival.due(FESTIVAL.wait / 2, true));
  assert.ok(festival.due(FESTIVAL.wait, true));
  festival.start();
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
  festival.start();
  festival.advance(startOf('spark') + FESTIVAL.glide);
  const there = festival.view(visitor, false);
  assert.notDeepEqual(there, visitor);
  festival.end();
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
