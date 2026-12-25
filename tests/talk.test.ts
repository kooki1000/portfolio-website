import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import town from '../src/game/data/town.json' with { type: 'json' };
import { readSave, writeSave } from '../src/game/logic/save.ts';
import { scriptFor, STAMPED, type Words } from '../src/game/logic/script.ts';
import { nearest, type Spot } from '../src/game/logic/spots.ts';
import { Talk } from '../src/game/logic/talk.ts';

test('types a line two characters at a time, then moves on', () => {
  const talk = new Talk(['Hello there', 'Bye']);
  assert.equal(talk.shown, 'He');
  talk.tick(28);
  assert.equal(talk.shown, 'Hell');
  assert.ok(talk.advance(), 'the first press finishes the line');
  assert.equal(talk.shown, 'Hello there');
  assert.ok(talk.advance());
  assert.equal(talk.line, 'Bye');
  talk.tick(1000);
  assert.ok(!talk.advance(), 'the last press ends the talk');
});

test('shows text at once when motion is reduced', () => {
  assert.equal(new Talk(['Hello there'], { instant: true }).shown, 'Hello there');
});

test('stays open while a choice is waiting', () => {
  const talk = new Talk(['Which?'], { asks: true, instant: true });
  assert.ok(talk.choosing);
  assert.ok(talk.advance());
});

test('has something to say for every person and thing', () => {
  const lines = new Proxy({} as Words['lines'], { get: (_, key) => [String(key)] });
  const words: Words = {
    lines,
    play: 'Play',
    notNow: 'Not now',
    ring: 'Ring',
    secrets: { count: '{got}', whale: 'w', horse: 'h', ray: 'r', rocket: 'k' },
    bell: { day: ['light'], night: ['dark'] },
    dumplings: { ask: '?', steamed: 'a', fried: 'b', afterSteamed: ['a'], afterFried: ['b'] },
    about: { elder: 'big', sellers: 'ate' },
    guest: { hungry: ['grr'], better: ['mm'], happy: ['more'], full: ['full'] },
  };
  // A door says nothing of its own: it leads inside.
  for (const { key, verb } of town.spots) {
    if (verb !== 'Enter') assert.ok(scriptFor(key, words).lines.length, key);
  }
  assert.equal(scriptFor('fried', words).choices?.length, 2);
  // A hidden lantern is dim alone, and says so until both have been touched.
  assert.deepEqual(scriptFor('lanternA', words).lines, ['lanternA']);
  assert.deepEqual(scriptFor('lanternB', words, new Set(), false, 'hungry', true).lines, [
    'lanternBWon',
  ]);
  assert.deepEqual(scriptFor('merge', words).lines, ['merge']);
  assert.deepEqual(scriptFor('merge', words, new Set(['merge'])).lines, ['mergeWon']);
  assert.equal(scriptFor('merge', words).choices?.[0].action, 'merge');
  assert.deepEqual(scriptFor('spark', words).lines, ['spark']);
  assert.deepEqual(scriptFor('spark', words, new Set(['spark'])).lines, ['sparkWon']);
  assert.equal(scriptFor('spark', words).choices?.[0].action, 'spark');
  assert.equal(scriptFor('wish', words).choices?.[0].action, 'wish');
  assert.deepEqual(scriptFor('wish', words, new Set(['wish'])).lines, ['wishWon']);
  assert.deepEqual(scriptFor('koi', words, new Set(['koi'])).lines, ['koiWon']);
  assert.equal(scriptFor('koi', words).choices?.[0].action, 'koi');
  // The Big Guest says how full they are, and is talked of until they are.
  assert.deepEqual(scriptFor('guest', words).lines, ['grr']);
  assert.deepEqual(scriptFor('guest', words, new Set(), false, 'happy').lines, ['more']);
  assert.deepEqual(scriptFor('elder', words).lines, ['big', 'elder']);
  assert.deepEqual(scriptFor('elder', words, new Set(), false, 'full').lines, ['elder']);
  assert.deepEqual(scriptFor('fried', words).lines, ['ate', '?']);
  assert.deepEqual(scriptFor('fried', words, new Set(), true, 'full').lines, ['?']);
});

test('gives every keeper of a game something to say once its stamp is won', () => {
  for (const lang of ['en', 'ja']) {
    const yaml = readFileSync(new URL(`../src/content/game/${lang}.yaml`, import.meta.url), 'utf8');
    for (const key of STAMPED) {
      assert.match(yaml, new RegExp(`^  ${key}Won:\\n    - `, 'm'), `${lang}.yaml lacks ${key}Won`);
    }
  }
});

test('picks the closest thing in reach', () => {
  const spots = town.spots as unknown as Spot[];
  const [first] = spots;
  assert.equal(nearest(spots, first.x, first.y)?.key, first.key);
  assert.equal(nearest(spots, town.start[0], town.start[1]), undefined);
});

test('keeps a visit between pages, and ignores anything it cannot read', () => {
  const saved = {
    x: 100,
    y: 200,
    stamps: ['merge'],
    best: { merge: 42 },
    clock: 50,
    time: 'night' as const,
    secrets: ['cats'],
    lanterns: ['lanternA'],
    festival: true,
    played: ['koi'],
  };
  assert.deepEqual(readSave(writeSave(saved)), saved);
  for (const text of [
    null,
    '',
    'nonsense',
    '{}',
    '{"version":9,"x":1,"y":1,"stamps":[]}',
    'null',
  ]) {
    assert.equal(readSave(text), null, String(text));
  }
  assert.equal(readSave('{"version":1,"x":1,"y":1,"stamps":[2]}'), null);
  assert.equal(readSave('{"version":1,"x":1,"y":1,"stamps":[],"best":{"merge":"9"}}'), null);
  assert.equal(readSave('{"version":1,"x":1,"y":1,"stamps":[],"clock":"9"}'), null);
  assert.equal(readSave('{"version":1,"x":1,"y":1,"stamps":[],"time":"noon"}'), null);
  assert.equal(readSave('{"version":1,"x":1,"y":1,"stamps":[],"festival":"yes"}'), null);
  // A visit from before there were games, before the day passed, or before the festival.
  const old = readSave('{"version":1,"x":1,"y":1,"stamps":[]}');
  assert.deepEqual(old?.best, {});
  assert.equal(old?.clock, 0);
  assert.equal(old?.time, 'auto');
  assert.equal(old?.festival, false);
});

test('has some townsfolk speak of the festival once it has come, before what they always say', () => {
  const lines = new Proxy({} as Words['lines'], { get: (_, key) => [String(key)] });
  const words = { lines, afterwards: { elder: 'What a night.' } } as unknown as Words;
  const say = (key: string, festive: boolean) => scriptFor(key, words, new Set(), festive).lines;
  assert.deepEqual(say('elder', false), ['elder']);
  assert.deepEqual(say('elder', true), ['What a night.', 'elder']);
  assert.deepEqual(say('well', true), ['well']);
});

test('carries on from the same line in other words', () => {
  const talk = new Talk(['One.', 'Two, which is longer.'], { instant: false });
  talk.tick(1000);
  talk.advance();
  talk.reword(['いち。', 'に、こちらのほうが長いです。']);
  assert.equal(talk.line, 'に、こちらのほうが長いです。');
  assert.equal(talk.typed, false);
  talk.advance();
  talk.reword(['One.', 'Two.']);
  // What was typed to the end stays so.
  assert.equal(talk.shown, 'Two.');
});
