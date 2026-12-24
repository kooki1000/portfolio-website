import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WISH } from '../src/game/data/wish.ts';
import { random } from '../src/game/logic/random.ts';
import {
  notches,
  fly,
  gone,
  launch,
  preview,
  touches,
  windAt,
  WishRules,
  type Point,
} from '../src/game/logic/wish.ts';

const rules = (seed = 7) => new WishRules(WISH, seed);
const seeds = (count: number) => Array.from({ length: count }, (_, seed) => seed);

/** Fly the lantern in the air until it is gone. */
function finish(game: WishRules) {
  while (game.flight) game.step();
}

/** Every place a pull takes a lantern. */
function path(game: WishRules, pull: Point): Point[] {
  const lantern = launch(WISH, pull)!;
  const places: Point[] = [];
  while (!gone(WISH, lantern)) {
    fly(WISH, game.winds, lantern);
    places.push({ x: lantern.x, y: lantern.y });
  }
  return places;
}

/** A pull downward and to either side, as someone aiming up into the sky would make. */
function somePull(draw: () => number): Point {
  const angle = (draw() - 0.5) * Math.PI * 0.95;
  const length = 15 + draw() * (WISH.pull.max - 15);
  return { x: Math.sin(angle) * length, y: Math.cos(angle) * length };
}

test('hangs the same tags in the same wind for the same seed', () => {
  assert.deepEqual(rules().tags, rules().tags);
  assert.deepEqual(rules().winds, rules().winds);
  assert.notDeepEqual(rules().tags, rules(8).tags);
});

test('hangs every tag in the sky, apart from the others', () => {
  for (const seed of seeds(300)) {
    const { tags } = rules(seed);
    assert.equal(tags.length, WISH.tags, `seed ${seed}`);
    tags.forEach((tag, i) => {
      assert.ok(Math.abs(tag.x) <= WISH.sky.width / 2 - 12, `seed ${seed}`);
      assert.ok(tag.y >= -WISH.sky.height / 2 + 12 && tag.y < WISH.start.y - 25, `seed ${seed}`);
      for (const other of tags.slice(i + 1)) {
        assert.ok(Math.hypot(tag.x - other.x, tag.y - other.y) >= 22, `seed ${seed}`);
      }
    });
  }
});

test('blows both ways in every sky', () => {
  for (const seed of seeds(100)) {
    const { winds } = rules(seed);
    assert.equal(winds.length, WISH.wind.parts.length + 1);
    assert.ok(winds.some((speed) => speed > 0) && winds.some((speed) => speed < 0), `seed ${seed}`);
  }
});

test('turns the wind smoothly from one layer into the next', () => {
  const winds = [-20, 10, 6];
  const [upper] = WISH.wind.parts;
  assert.equal(windAt(WISH, winds, -90), -20);
  assert.equal(windAt(WISH, winds, upper), -5);
  assert.equal(windAt(WISH, winds, 50), 6);
});

test('keeps hold of a lantern on a short pull', () => {
  const game = rules();
  assert.equal(game.release({ x: 2, y: 3 }), false);
  assert.equal(game.left, WISH.lanterns);
  assert.equal(game.ready, true);
});

test('lets go of one lantern at a time', () => {
  const game = rules();
  assert.equal(game.release({ x: 0, y: 30 }), true);
  assert.equal(game.ready, false);
  assert.equal(game.release({ x: 0, y: 30 }), false);
  assert.equal(game.left, WISH.lanterns - 1);
});

test('flies away from the pull, never downward, and no faster for pulling too far', () => {
  const up = launch(WISH, { x: -20, y: 20 })!;
  assert.ok(up.vx > 0 && up.vy < 0);
  assert.equal(launch(WISH, { x: 30, y: -10 })!.vy, 0);
  const [far, most] = [500, WISH.pull.max].map((y) => launch(WISH, { x: 0, y })!.vy);
  assert.ok(Math.abs(far - most) < 1e-9);
});

test('draws the dotted line along the flight the pull gives', () => {
  const game = rules();
  const pull = { x: 18, y: 30 };
  const dots = preview(WISH, game.winds, pull);
  const flown = path(game, pull);
  assert.ok(dots.length > 8);
  dots.forEach((dot, i) => assert.deepEqual(dot, flown[(i + 1) * 8 - 1]));
});

test('scores more for each further tag one lantern catches', () => {
  const game = rules();
  const pull = { x: 0, y: 40 };
  const flown = path(game, pull);
  const met = game.tags.filter((tag) => flown.some((at) => touches(WISH, at, tag))).length;
  game.release(pull);
  finish(game);
  assert.equal(game.caught, met);
  assert.equal(game.score, (WISH.points * met * (met + 1)) / 2);
});

test('catches a tag only once', () => {
  const game = rules();
  const pull = { x: 0, y: 40 };
  game.release(pull);
  finish(game);
  const [caught, score] = [game.caught, game.score];
  game.release(pull);
  finish(game);
  assert.deepEqual([game.caught, game.score], [caught, score]);
});

test('pays for the spare lanterns once, when the last tag is caught', () => {
  const game = rules();
  const pull = { x: 0, y: 40 };
  const flown = path(game, pull);
  // Count every tag as caught already, but one that this pull meets.
  const last = game.tags.find((tag) => flown.some((at) => touches(WISH, at, tag)))!;
  for (const tag of game.tags) (tag as { caught: boolean }).caught = tag !== last;
  game.caught = game.tags.length - 1;
  game.release(pull);
  finish(game);
  assert.equal(game.score, WISH.points + WISH.spare * (WISH.lanterns - 1));
  assert.equal(game.over, true);
  assert.equal(game.ready, false);
});

test('ends the round with the last lantern', () => {
  const game = rules();
  for (let i = 0; i < WISH.lanterns; i++) {
    assert.equal(game.over, false);
    game.release({ x: 0, y: 30 });
    finish(game);
  }
  assert.equal(game.over, true);
  assert.equal(game.release({ x: 0, y: 30 }), false);
});

test('gives the stamp for enough tags', () => {
  const game = rules();
  game.caught = WISH.goal - 1;
  assert.equal(game.stamped, false);
  game.caught = WISH.goal;
  assert.equal(game.stamped, true);
});

test('hangs every tag where some pull can reach it', () => {
  const pulls: Point[] = [];
  for (let angle = -1.5; angle <= 1.5; angle += 0.075) {
    for (let length = 8; length <= WISH.pull.max; length += 3) {
      pulls.push({ x: Math.sin(angle) * length, y: Math.cos(angle) * length });
    }
  }
  for (const seed of seeds(20)) {
    const game = rules(seed);
    const flights = pulls.map((pull) => path(game, pull));
    for (const tag of game.tags) {
      assert.ok(
        flights.some((flown) => flown.some((at) => touches(WISH, at, tag))),
        `seed ${seed}: nothing reaches ${tag.x}, ${tag.y}`,
      );
    }
  }
});

test('can be won on a casual first try', () => {
  // A player who tries three pulls for each lantern and lets go of the one whose dotted line meets
  // the most tags.
  let won = 0;
  const rounds = seeds(300);
  for (const seed of rounds) {
    const game = rules(seed);
    const draw = random(seed + 1000);
    while (game.ready) {
      const worth = (pull: Point) => {
        const dots = preview(WISH, game.winds, pull);
        return game.tags.filter((tag) => !tag.caught && dots.some((at) => touches(WISH, at, tag)))
          .length;
      };
      const pulls = [somePull(draw), somePull(draw), somePull(draw)];
      game.release(pulls.sort((a, b) => worth(b) - worth(a))[0]);
      finish(game);
    }
    if (game.stamped) won++;
  }
  assert.ok(won / rounds.length > 0.92, `won ${won} of ${rounds.length}`);
});

test('a pull passes three notches on its way to the longest', () => {
  const pulled = (length: number) => notches(WISH, { x: 0, y: length });
  assert.equal(pulled(WISH.pull.min), 0);
  assert.equal(pulled(WISH.pull.max * 0.4), 1);
  assert.equal(pulled(WISH.pull.max * 0.7), 2);
  assert.equal(pulled(WISH.pull.max), 3);
  assert.equal(pulled(WISH.pull.max * 3), 3);
});
