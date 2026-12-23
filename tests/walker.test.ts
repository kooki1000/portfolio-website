import assert from 'node:assert/strict';
import test from 'node:test';
import town from '../src/game/data/town.json' with { type: 'json' };
import { hits, type Ground } from '../src/game/logic/collision.ts';
import { spotAt, type Spot } from '../src/game/logic/spots.ts';
import { NO_KEYS, Walker, type Keys } from '../src/game/logic/walker.ts';

const ground = town as unknown as Ground;
const spots = town.spots as unknown as Spot[];
const FRAME = 1 / 60;

const arrive = () => new Walker(ground, town.start[0], town.start[1], 1);

/** Hold some keys for a while. */
function hold(walker: Walker, keys: Partial<Keys>, seconds: number) {
  for (let t = 0; t < seconds; t += FRAME) walker.update(FRAME, { ...NO_KEYS, ...keys });
}

/** Follow the route to its end. */
function finish(walker: Walker) {
  for (let t = 0; walker.walking && t < 60; t += FRAME) walker.update(FRAME, NO_KEYS);
}

test('walks from the arrival point to every person and thing, and back', () => {
  for (const spot of spots) {
    const walker = arrive();
    walker.walkTo(spot.x, spot.y);
    finish(walker);
    assert.ok(
      Math.hypot(walker.x - spot.x, walker.y - spot.y) < spot.r,
      `cannot reach ${spot.key}`,
    );
    walker.walkTo(...(town.start as [number, number]));
    finish(walker);
    assert.ok(
      Math.hypot(walker.x - town.start[0], walker.y - town.start[1]) < 8,
      `stuck at ${spot.key}`,
    );
  }
});

test('never leaves open ground on the way', () => {
  const walker = arrive();
  for (const spot of spots) {
    walker.walkTo(spot.x, spot.y);
    for (let t = 0; walker.walking && t < 60; t += FRAME) {
      walker.update(FRAME, NO_KEYS);
      assert.ok(!hits(ground, walker.x, walker.y), `inside a wall on the way to ${spot.key}`);
    }
  }
});

test('lands on open ground at each place on the map', () => {
  for (const [key, , x, y] of town.places as [string, string, number, number][]) {
    assert.ok(!hits(ground, x, y), `${key} is inside something`);
    const spot = spots.find((s) => s.key === key)!;
    assert.ok(Math.hypot(x - spot.x, y - spot.y) < spot.r, `${key} is too far from its keeper`);
  }
});

test('walks with the keys, and faster with run', () => {
  const walker = arrive();
  hold(walker, { up: true }, 0.5);
  assert.ok(Math.abs(town.start[1] - walker.y - 50) < 3, `walked ${town.start[1] - walker.y}`);
  assert.equal(walker.facing, 1);
  const runner = arrive();
  hold(runner, { up: true, run: true }, 0.5);
  assert.ok(runner.y < walker.y - 20);
});

test('stops at the river bank', () => {
  const walker = new Walker(ground, 400, 430, 0);
  hold(walker, { down: true }, 2);
  assert.ok(walker.y < town.river[0], `reached ${walker.y}`);
});

test('crosses both bridges down the middle with one key held', () => {
  for (const x of [264, 576]) {
    const walker = new Walker(ground, x, 430, 0);
    hold(walker, { down: true }, 1.5);
    assert.ok(walker.y > town.river[1], `stopped at ${walker.x}, ${walker.y}`);
    assert.equal(walker.x, x);
  }
});

test('slides round the corner of a bridge instead of stopping', () => {
  // Just off the main bridge's left rail.
  const walker = new Walker(ground, 558, 440, 0);
  hold(walker, { down: true }, 1.5);
  assert.ok(walker.y > town.river[1], `stopped at ${walker.x}, ${walker.y}`);
});

test('keeps the companions behind the visitor', () => {
  const walker = arrive();
  assert.ok(walker.follower(18).y > walker.y);
  // The same spacing whether the screen draws 30 or 120 times a second.
  for (const frame of [1 / 30, FRAME, 1 / 120]) {
    const walker = arrive();
    for (let s = 0; s < 1; s += frame) walker.update(frame, { ...NO_KEYS, up: true });
    assert.ok(Math.abs(walker.follower(18).y - walker.y - 18) < 1, `at ${frame}`);
    assert.ok(Math.abs(walker.follower(36).y - walker.y - 36) < 1, `at ${frame}`);
  }
});

test('finds the person or thing under a click', () => {
  const [spot] = spots;
  assert.equal(spotAt(spots, spot.hit[0] + 1, spot.hit[1] + 1)?.key, spot.key);
  assert.equal(spotAt(spots, town.start[0], town.start[1]), undefined);
});
