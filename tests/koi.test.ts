import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KOI } from '../src/game/data/koi.ts';
import { KoiRules } from '../src/game/logic/koi.ts';

const rules = (seed = 7) => new KoiRules(KOI, seed);
/** A roll that always brings a koi, and one that brings the turtle whenever it can come. */
const KOI_ROLL = 1;
const TURTLE_ROLL = 0;

test('brings the same catches for the same seed', () => {
  const catches = (seed: number) => {
    const game = rules(seed);
    const seen: boolean[] = [];
    for (let i = 0; i < 40 && !game.over; i++) seen.push(game.cast()!.turtle);
    return seen;
  };
  assert.deepEqual(catches(7), catches(7));
  assert.notDeepEqual(catches(7), catches(8));
});

test('fills the bucket and keeps what is banked', () => {
  const game = rules();
  game.cast(KOI_ROLL);
  game.cast(KOI_ROLL);
  assert.equal(game.bucket, 2);
  assert.equal(game.banked, 0);
  assert.equal(game.bank(), 2);
  assert.deepEqual([game.bucket, game.banked, game.left], [0, 2, KOI.buckets - 1]);
});

test('has nothing to bank from an empty bucket, and keeps the bucket', () => {
  const game = rules();
  assert.equal(game.bank(), 0);
  assert.equal(game.left, KOI.buckets);
});

test('tips only the bucket, never what is banked', () => {
  const game = rules();
  game.cast(KOI_ROLL);
  game.bank();
  game.cast(KOI_ROLL);
  game.cast(KOI_ROLL);
  assert.deepEqual(game.cast(TURTLE_ROLL), { turtle: true, lost: 2 });
  assert.deepEqual([game.bucket, game.banked, game.left], [0, 1, KOI.buckets - 2]);
});

test('never sends the turtle to an empty bucket, and grows it crosser as the bucket fills', () => {
  const game = rules();
  assert.equal(game.risk, 0);
  assert.equal(game.mood, 0);
  let before = 0;
  for (let i = 0; i < KOI.risk.length + 3; i++) {
    assert.deepEqual(game.cast(KOI_ROLL), { turtle: false });
    assert.ok(game.risk >= before && game.risk < 1);
    before = game.risk;
  }
  assert.equal(game.risk, KOI.risk.at(-1));
  assert.equal(game.mood, KOI.moods.length);
});

test('ends the round after the last bucket', () => {
  const game = rules();
  for (let i = 0; i < KOI.buckets; i++) {
    assert.equal(game.over, false);
    game.cast(KOI_ROLL);
    game.bank();
  }
  assert.equal(game.over, true);
  assert.equal(game.cast(), null);
  assert.equal(game.bank(), 0);
  assert.equal(game.banked, KOI.buckets);
});

test('wins the stamp once enough koi are banked', () => {
  const game = rules();
  for (let i = 0; i < KOI.goal - 1; i++) game.cast(KOI_ROLL);
  game.bank();
  assert.equal(game.won, false);
  game.cast(KOI_ROLL);
  game.bank();
  assert.equal(game.won, true);
});

test('lets a first try win the stamp, but not by banking every koi alone', () => {
  const rounds = 4000;
  /** How often a visitor who banks at `keep` koi earns the stamp. */
  const wins = (keep: number) => {
    let won = 0;
    for (let seed = 0; seed < rounds; seed++) {
      const game = rules(seed);
      while (!game.over) {
        if (game.bucket >= keep) game.bank();
        else game.cast();
      }
      if (game.won) won++;
    }
    return won / rounds;
  };
  for (const keep of [2, 3, 4, 5]) assert.ok(wins(keep) > 0.9, `banking at ${keep}`);
  assert.equal(wins(1), 0);
  assert.ok(wins(8) < 0.5, 'and greed does not pay');
});
