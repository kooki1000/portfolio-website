import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SPARK } from '../src/game/data/spark.ts';
import { random } from '../src/game/logic/random.ts';
import { placeSky, SparkRules } from '../src/game/logic/spark.ts';

const STEP = 1 / 60;
const { width, height } = SPARK.sky;

const rules = (seed = 7) => new SparkRules(SPARK, seed);
const pass = (game: SparkRules, seconds: number) => {
  for (let t = 0; t < seconds; t += STEP) game.step(STEP);
};
const burnOut = (game: SparkRules) => {
  for (let i = 0; i < 3600 && game.phase !== 'done'; i++) game.step(STEP);
};
/** Hold every shell still in the far corner, then stand these ones where asked. */
function set(game: SparkRules, ...places: [number, number][]) {
  for (const [i, shell] of game.shells.entries()) {
    const [x, y] = places[i] ?? [width - 3, height - 3];
    Object.assign(shell, { x, y, vx: 0, vy: 0 });
  }
}

test('fills the sky with drifting shells, the same ones for the same seed', () => {
  assert.equal(rules().shells.length, SPARK.shells);
  assert.deepEqual(rules().shells, rules().shells);
  assert.notDeepEqual(rules().shells, rules(8).shells);
});

test('keeps drifting shells inside the sky', () => {
  const game = rules();
  const [first] = game.shells;
  const from = first.x;
  pass(game, 90);
  assert.notEqual(first.x, from);
  for (const { x, y } of game.shells) {
    assert.ok(x >= SPARK.body && x <= width - SPARK.body, `${x} across`);
    assert.ok(y >= SPARK.body && y <= height - SPARK.body, `${y} down`);
  }
});

test('gives one spark, and only inside the sky', () => {
  const game = rules();
  assert.equal(game.strike(-1, 20), false);
  assert.equal(game.strike(20, height + 1), false);
  assert.equal(game.phase, 'ready');
  assert.equal(game.strike(20, 20), true);
  assert.equal(game.strike(100, 100), false);
  assert.equal(game.bursts.length, 1);
});

test('carries the fire from shell to shell, as far as each burst reaches', () => {
  const game = rules();
  const near = SPARK.burst - 2;
  // The second is beyond the spark but within the first's burst. The third is beyond them both.
  set(game, [60, 30], [60 + near, 30], [60 + near * 2, 30], [60 + near * 4, 30]);
  assert.ok(game.strike(60 - SPARK.spark + 2, 30));
  burnOut(game);
  assert.deepEqual(
    game.shells.slice(0, 4).map((shell) => shell.lit),
    [true, true, true, false],
  );
  assert.equal(game.lit, 3);
  assert.equal(game.won, false);
});

test('sets off nothing once a burst is fading', () => {
  const game = rules();
  set(game);
  game.strike(30, 30);
  pass(game, SPARK.grow + SPARK.hold + STEP * 2);
  assert.equal(game.reachOf(game.bursts[0]), 0);
  Object.assign(game.shells[0], { x: 30, y: 30 });
  burnOut(game);
  assert.equal(game.lit, 0);
});

test('ends the round when the last burst has gone', () => {
  const game = rules();
  set(game);
  game.strike(30, 30);
  pass(game, SPARK.grow + SPARK.hold);
  assert.equal(game.phase, 'burning');
  pass(game, SPARK.fade + 0.1);
  assert.equal(game.phase, 'done');
});

test('lets a casual first try earn the stamp more often than not', () => {
  // Someone who watches for a moment, then clicks somewhere around the middle.
  const hand = random(1);
  let wins = 0;
  const rounds = 200;
  for (let i = 0; i < rounds; i++) {
    const game = rules(i);
    pass(game, 1 + hand() * 5);
    game.strike(width * (0.3 + hand() * 0.4), height * (0.3 + hand() * 0.4));
    burnOut(game);
    if (game.won) wins++;
  }
  assert.ok(wins >= rounds * 0.6, `${wins} of ${rounds} won`);
  assert.ok(wins <= rounds * 0.85, `${wins} of ${rounds} won, which is too easy`);
});

const SCREEN = { width: 480, height: 300 };
const CORNER = { left: 7, top: 8, right: 87, bottom: 90 };
const MENU = { left: 410, top: 8, right: 472, bottom: 60 };

test('puts the sky in the middle of the screen when the windows are clear of it', () => {
  assert.deepEqual(placeSky(SCREEN, SPARK.sky, CORNER, MENU), { x: 120, y: 76 });
});

test('moves the sky clear of the score and the menu in a narrow window', () => {
  const screen = { width: 350, height: 300 };
  const menu = { left: 263, top: 12, right: 338, bottom: 88 };
  const score = { left: 10, top: 12, right: 90, bottom: 110 };
  assert.deepEqual(placeSky(screen, SPARK.sky, score, menu), { x: 94, y: 92 });
});
