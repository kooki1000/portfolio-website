import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STALL } from '../src/game/data/stall.ts';
import {
  coursesFilled,
  StallRules,
  STEPS,
  TICKS,
  type CardKey,
  type StallEvent,
  type Step,
} from '../src/game/logic/stall.ts';

const FRAME = 1 / TICKS;
const [FIRST, SECOND, THIRD] = [0, 1, 2];

function at(course: number, seed = 1) {
  const game = new StallRules(STALL, seed);
  game.start(course);
  return game;
}

/** Ring the bell and run to the end, doing `meanwhile` before each tick. */
function ring(game: StallRules, meanwhile?: (tick: number) => void) {
  assert.ok(game.ring());
  const events: StallEvent[] = [];
  for (let tick = 0; game.phase === 'running'; tick++) {
    meanwhile?.(tick);
    events.push(...game.step(FRAME));
  }
  return events;
}

const count = (events: StallEvent[], kind: StallEvent['kind'], before?: Step) =>
  events.filter(
    (e) => e.kind === kind && (!before || (e.kind === 'tumbled' && e.before === before)),
  ).length;

function withCards(course: number, ...cards: CardKey[]) {
  const game = at(course);
  for (const card of cards) assert.ok(game.place(card));
  return game;
}

test('fills half the tummy at the first course as it stands, with dough piling at the steamer', () => {
  const game = at(FIRST);
  const events = ring(game);
  assert.equal(game.eaten, STALL.courses[FIRST].target / 2);
  assert.equal(game.phase, 'choosing');
  assert.equal(game.waiting.steamer, STALL.courses[FIRST].counter);
  assert.ok(count(events, 'tumbled', 'steamer') > 0);
  assert.equal(count(events, 'tumbled', 'helper'), 0);
});

test('fills the first course with a second steamer, just as the time is up', () => {
  const game = withCards(FIRST, 'secondSteamer');
  ring(game);
  assert.equal(game.phase, 'filled');
  assert.equal(game.time, STALL.run);
});

test('fills the second course only with the big steamer and one of the helper’s two cards', () => {
  const { cards } = STALL.courses[SECOND];
  const filled: string[] = [];
  for (const [i, first] of cards.entries()) {
    for (const second of cards.slice(i + 1)) {
      const game = withCards(SECOND, first, second);
      ring(game);
      if (game.phase === 'filled') filled.push(`${first} ${second}`);
      else assert.ok(game.eaten <= (STALL.courses[SECOND].target * 2) / 3, `${first} ${second}`);
    }
    const alone = withCards(SECOND, first);
    ring(alone);
    assert.notEqual(alone.phase, 'filled', first);
  }
  assert.deepEqual(filled, ['bigSteamer tray', 'bigSteamer closer']);
});

test('moves the pile on to the helper with the big steamer alone', () => {
  const game = withCards(SECOND, 'bigSteamer');
  ring(game);
  assert.equal(game.waiting.helper, STALL.courses[SECOND].counter);
  assert.ok(game.waiting.steamer <= 1);
});

test('only buries the stall in dough with a second cook', () => {
  const plain = ring(at(SECOND));
  const game = withCards(SECOND, 'secondCook');
  const more = ring(game);
  assert.equal(game.eaten, STALL.courses[SECOND].target / 3);
  assert.ok(count(more, 'tumbled') > count(plain, 'tumbled') * 2);
});

test('holds the cards to what the course offers, and to two at once', () => {
  const game = at(SECOND);
  assert.equal(game.place('secondSteamer'), false);
  assert.ok(game.place('tray'));
  assert.equal(game.place('tray'), false);
  assert.ok(game.place('closer'));
  assert.equal(game.place('bigSteamer'), false);
  assert.ok(game.takeBack('tray'));
  assert.ok(game.place('bigSteamer'));
  assert.equal(game.speed('steamer'), 3);
  assert.equal(game.speed('helper'), 3);
  game.ring();
  assert.equal(game.takeBack('closer'), false);
});

/** Play the busy night, sending the spare helper to each trouble after `delay` seconds. */
function night(seed: number, delay: number) {
  const game = at(THIRD, seed);
  const { lasts } = STALL.courses[THIRD].trouble!;
  ring(game, (tick) => {
    const since = tick % (lasts * TICKS);
    if (since === Math.round(delay * TICKS)) game.send(game.trouble!);
  });
  return game;
}

/** A seed for each of the six orders that trouble can come in. */
const seeds = new Map<string, number>();
for (let seed = 1; seeds.size < 6 && seed < 500; seed++) {
  const game = at(THIRD, seed);
  game.ring();
  if (!seeds.has(game.order.join())) seeds.set(game.order.join(), seed);
}

test('brings trouble to each step once, in every order', () => {
  assert.equal(seeds.size, 6);
  const events = ring(at(THIRD));
  const struck = events.flatMap((e) => (e.kind === 'trouble' ? [e.at] : []));
  assert.deepEqual([...struck].sort(), [...STEPS].sort());
});

test('changes the order of trouble on every try', () => {
  const game = at(THIRD);
  let last = '';
  for (let i = 0; i < 30; i++) {
    if (game.phase !== 'choosing') game.start(THIRD);
    ring(game);
    assert.notEqual(game.order.join(), last);
    last = game.order.join();
  }
});

test('is won by moving the spare helper within two seconds of each trouble', () => {
  for (const [order, seed] of seeds) {
    for (const delay of [0, 1, 2]) {
      assert.equal(night(seed, delay).phase, 'filled', `${order} after ${delay} s`);
    }
  }
});

test('is lost by moving the spare helper three seconds late', () => {
  for (const [order, seed] of seeds) assert.notEqual(night(seed, 3).phase, 'filled', order);
});

test('is never won with the spare helper left in one place, or left out', () => {
  for (const [order, seed] of seeds) {
    for (const step of [null, ...STEPS]) {
      const game = at(THIRD, seed);
      if (step) game.send(step);
      ring(game);
      assert.notEqual(game.phase, 'filled', `${order}, helper at ${step}`);
    }
  }
});

test('gives three lanterns on the first ring, two on the second and one on the third', () => {
  for (const [misses, lanterns] of [
    [0, 3],
    [1, 2],
    [2, 1],
  ]) {
    const game = at(FIRST);
    for (let i = 0; i < misses; i++) ring(game);
    game.place('secondSteamer');
    const events = ring(game);
    assert.deepEqual(events.at(-1), { kind: 'filled', lanterns });
    assert.deepEqual(game.lanterns, [lanterns, 0, 0]);
  }
});

test('yawns after three rings, and starts the course again with no penalty', () => {
  const game = at(FIRST);
  ring(game);
  ring(game);
  ring(game);
  assert.equal(game.phase, 'yawn');
  assert.equal(game.ring(), false);
  game.start(FIRST);
  assert.equal(game.rung, 0);
  game.place('secondSteamer');
  ring(game);
  assert.equal(game.lanterns[FIRST], 3);
});

test('keeps the best lanterns, and is fed once all three courses are filled', () => {
  const game = new StallRules(STALL, 1, [3, 2]);
  assert.equal(coursesFilled(game.lanterns), 2);
  assert.equal(game.fed, false);
  ring(game);
  game.place('secondSteamer');
  ring(game);
  assert.deepEqual(game.lanterns, [3, 2, 0]);
  assert.ok(new StallRules(STALL, 1, [1, 1, 1]).fed);
});

test('plays the same however the frames fall', () => {
  const uneven = withCards(SECOND, 'bigSteamer', 'tray');
  const even = withCards(SECOND, 'bigSteamer', 'tray');
  ring(even);
  uneven.ring();
  for (let i = 0; uneven.phase === 'running'; i++) uneven.step([0.004, 0.051, 0.0167][i % 3]);
  assert.equal(uneven.eaten, even.eaten);
  assert.equal(uneven.time, even.time);
  assert.deepEqual(uneven.waiting, even.waiting);
});

test('shows the pile in a practice run that costs no ring', () => {
  const stall = new StallRules(STALL, 1);
  assert.ok(stall.rehearse(6));
  const events = stall.step(10);
  assert.equal(events.at(-1)?.kind, 'shown');
  assert.equal(stall.phase, 'choosing');
  assert.equal(stall.rung, 0);
  assert.ok(stall.waiting.steamer >= 5, 'dough should be waiting for the steamer');
  assert.deepEqual(stall.lanterns, [0, 0, 0]);
  // The ring that follows starts afresh and counts.
  assert.ok(stall.ring());
  // Just the one that always waits there at the bell.
  assert.equal(stall.waiting.steamer, 1);
  assert.equal(stall.rung, 1);
});
