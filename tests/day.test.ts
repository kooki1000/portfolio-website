import assert from 'node:assert/strict';
import test from 'node:test';
import { DAY } from '../src/game/data/day.ts';
import { Day, nextMode, partAt } from '../src/game/logic/day.ts';

test('goes from afternoon to evening to night, and stays there', () => {
  const day = new Day();
  assert.equal(day.part, 'afternoon');
  assert.equal(partAt(DAY.evening - 1), 'afternoon');
  assert.equal(partAt(DAY.evening), 'evening');
  assert.equal(partAt(DAY.night), 'night');
  day.pass(1000);
  assert.equal(day.clock, DAY.end);
  day.follow(10);
  assert.equal(day.level, 1);
  assert.equal(day.part, 'night');
});

test('changes the light gradually, or at once when motion is reduced', () => {
  const day = new Day();
  day.pass(DAY.stamp);
  day.follow(DAY.fade / 10);
  assert.ok(Math.abs(day.level - 0.1) < 1e-9);
  day.follow(0.001, true);
  assert.equal(day.level, DAY.stamp / DAY.end);
});

test('draws one light for each part of the day when motion is reduced', () => {
  const day = new Day();
  const drawn = () => {
    day.follow(0, true);
    return day.shown(true);
  };
  day.pass(DAY.evening - 1);
  assert.equal(drawn(), 0);
  day.pass(1);
  assert.equal(drawn(), 0.5);
  day.pass(DAY.night - DAY.evening - 1);
  assert.equal(drawn(), 0.5);
  day.pass(1);
  assert.equal(drawn(), 1);
  // Without it, the light is whatever it has got to.
  assert.equal(day.shown(false), day.level);
});

test('brings night after two stamps', () => {
  const day = new Day();
  day.pass(DAY.stamp);
  day.pass(DAY.stamp);
  day.follow(10);
  assert.equal(day.part, 'night');
});

test('lets the temple bell turn day into night and back', () => {
  const day = new Day();
  day.ring();
  assert.equal(day.mode, 'night');
  day.follow(10);
  day.ring();
  // The clock says afternoon anyway, so night can still fall by itself.
  assert.equal(day.mode, 'auto');
  day.follow(10);
  assert.equal(day.part, 'afternoon');
  // Ringing back and forth after dark ends on the clock too.
  day.pass(DAY.end);
  day.follow(10);
  day.ring();
  assert.equal(day.mode, 'day');
  day.follow(10);
  day.ring();
  assert.equal(day.mode, 'auto');
});

test('can be held at day or night while the clock runs on', () => {
  const day = new Day(40);
  assert.equal(day.part, 'evening');
  day.cycle();
  assert.equal(day.mode, 'day');
  day.follow(10);
  assert.equal(day.part, 'afternoon');
  day.cycle();
  day.follow(10);
  assert.equal(day.part, 'night');
  day.pass(5);
  day.cycle();
  assert.equal(day.mode, 'auto');
  day.follow(10);
  assert.equal(day.level, 45 / DAY.end);
  assert.equal(nextMode('night'), 'auto');
});
