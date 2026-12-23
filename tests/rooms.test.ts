import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import rooms from '../src/game/data/rooms.json' with { type: 'json' };
import type { Room, RoomKey } from '../src/game/data/rooms.ts';
import town from '../src/game/data/town.json' with { type: 'json' };
import { hits, type Ground, type Point } from '../src/game/logic/collision.ts';
import {
  ARRIVE,
  doorBy,
  groundIn,
  lightAt,
  litFaces,
  openNear,
  OUTSIDE,
  pushes,
  roomAt,
  roomScript,
  shows,
  spotsIn,
  type RoomWords,
} from '../src/game/logic/rooms.ts';
import { router } from '../src/game/logic/route.ts';
import { nearest } from '../src/game/logic/spots.ts';
import { NO_KEYS, Walker } from '../src/game/logic/walker.ts';

const ROOMS = rooms.rooms as unknown as Record<RoomKey, Room>;
const KEYS = Object.keys(ROOMS) as RoomKey[];
const TIMES = [false, true];

test('has a door in town for each of the six rooms, and a room for each door', () => {
  assert.equal(KEYS.length, 6);
  const doors = town.spots.filter(({ verb }) => verb === 'Enter').map(({ key }) => key);
  assert.deepEqual(
    doors.toSorted(),
    KEYS.flatMap((key) => ROOMS[key].doors.map((d) => d.town)).toSorted(),
  );
  for (const door of doors) assert.ok(roomAt(ROOMS, door), door);
  assert.equal(roomAt(ROOMS, 'sign'), undefined);
  // The workshop's two front doors lead into one long room.
  assert.equal(roomAt(ROOMS, 'workshopWest'), 'workshop');
  assert.equal(roomAt(ROOMS, 'workshopEast'), 'workshop');
  assert.equal(doorBy(ROOMS.workshop, 150), 'workshopWest');
  assert.equal(doorBy(ROOMS.workshop, 330), 'workshopEast');
});

/** Walk by the game's own route finding and say where the walker ends up. */
function walk(ground: Ground, from: Point, to: Point) {
  const walker = new Walker(ground, from.x, from.y, 1);
  walker.walkTo(to.x, to.y);
  for (let i = 0; i < 60 * 30 && walker.walking; i++) walker.update(1 / 60, NO_KEYS);
  return walker;
}

test('lets the visitor walk to everything in every room, by day and by night', () => {
  for (const key of KEYS) {
    const room = ROOMS[key];
    for (const dark of TIMES) {
      const ground = groundIn(room, dark);
      const spots = spotsIn(room, dark);
      for (const { x, town: door } of room.doors) {
        const inside = { x, y: ARRIVE.to };
        assert.ok(!hits(ground, x, ARRIVE.from), `${key}: ${door} is shut`);
        assert.ok(!hits(ground, inside.x, inside.y), `${key}: no room to come in by ${door}`);
        assert.ok(router(ground)(inside, { x, y: OUTSIDE }).length, `${key}: no way out`);
        for (const spot of spots) {
          const at = walk(ground, inside, spot);
          const where = `${key} ${spot.key} by ${dark ? 'night' : 'day'}, from ${door}`;
          assert.ok(Math.hypot(at.x - spot.x, at.y - spot.y) < spot.r, where);
          // And it is what the prompt offers there.
          assert.equal(nearest(spots, at.x, at.y)?.key, spot.key, where);
        }
      }
    }
  }
});

test('has something to say for everything in every room, in both languages', () => {
  const words: RoomWords = {
    name: 'Room',
    enter: { day: ['d'], night: ['n'] },
    lines: { keeper: { day: ['day'], night: ['night'] }, box: ['box'] },
    lantern: ['0', '1', '2', '3', '4'],
    answers: [{ label: 'Yes', reply: 'Good' }],
  };
  const at = { dark: false, stamps: 0 };
  assert.deepEqual(roomScript(words, 'box', at).lines, ['box']);
  assert.deepEqual(roomScript(words, 'lantern', { ...at, stamps: 3 }).lines, ['3']);
  assert.deepEqual(roomScript(words, 'keeper', { ...at, dark: true }), { lines: ['night'] });
  // The shopkeeper asks by day, and takes either answer.
  assert.deepEqual(roomScript(words, 'keeper', at).choices, [{ label: 'Yes', lines: ['Good'] }]);
  assert.throws(() => roomScript(words, 'nothing', at), /nothing/);

  // The build refuses a language that lacks a line, so this looks for the spots themselves.
  for (const lang of ['en', 'ja']) {
    const yaml = readFileSync(new URL(`../src/content/game/${lang}.yaml`, import.meta.url), 'utf8');
    const section = yaml.split('\nrooms:\n')[1];
    for (const key of KEYS) {
      const room = section.split(new RegExp(`^ {2}${key}:$`, 'm'))[1].split(/^ {2}\w+:$/m)[0];
      for (const { key: spot, verb } of ROOMS[key].spots) {
        // The bell, the lantern and the way out have their words elsewhere.
        if (verb === 'Out' || spot === 'bell' || spot === 'lantern') continue;
        assert.match(room, new RegExp(`^ {6}${spot}:$`, 'm'), `${lang}.yaml: ${key}.${spot}`);
      }
    }
  }
});

test('has other things to find by night than by day', () => {
  const keys = (key: RoomKey, dark: boolean) => spotsIn(ROOMS[key], dark).map((s) => s.key);
  assert.ok(keys('temple', false).includes('novice') && !keys('temple', false).includes('broom'));
  assert.ok(keys('temple', true).includes('broom') && !keys('temple', true).includes('novice'));
  assert.ok(
    !keys('teahouse', true).includes('master') && keys('teahouse', true).includes('dozing'),
  );
  assert.ok(keys('farmhouse', true).includes('cat') && !keys('farmhouse', true).includes('granny'));
});

test('takes a visitor in who walks up into a door', () => {
  const door = { x: 100, y: 200 };
  const up = { ...NO_KEYS, up: true };
  assert.ok(pushes(up, { x: 104, y: 206, moving: false }, door));
  assert.ok(!pushes(up, { x: 104, y: 206, moving: true }, door), 'still on the way');
  assert.ok(!pushes(up, { x: 120, y: 200, moving: false }, door), 'beside the door');
  assert.ok(!pushes({ ...up, left: true }, { x: 100, y: 200, moving: false }, door), 'sliding by');
  assert.ok(!pushes(NO_KEYS, { x: 100, y: 200, moving: false }, door), 'only standing there');
});

test('moves a visitor out from under whoever turns up', () => {
  const ground = {
    w: 100,
    h: 100,
    blocked: [[40, 40, 20, 20]] as [number, number, number, number][],
  };
  const at = openNear(ground, { x: 50, y: 50 });
  assert.ok(!hits(ground, at.x, at.y));
  assert.ok(Math.hypot(at.x - 50, at.y - 50) <= 20);
  assert.deepEqual(openNear(ground, { x: 10, y: 10 }), { x: 10, y: 10 });
});

test("lights the Great Lantern's face of each game that has its stamp", () => {
  const stamps = (...games: string[]) => new Set(games);
  assert.equal(litFaces(stamps('wish', 'merge')), 2);
  // Faces go left to right in the order of the games, not in the order they were won.
  assert.ok(shows({ face: 3 }, stamps('wish')));
  assert.ok(!shows({ face: 0 }, stamps('wish')));
  assert.ok(shows({ stamps: 1 }, stamps('wish')));
  assert.ok(!shows({ stamps: 0 }, stamps('wish')));
  assert.ok(shows({}, stamps()));
  // With all four the lantern is painted lit.
  const all = stamps('merge', 'spark', 'koi', 'wish');
  assert.ok(!shows({ face: 0 }, all) && shows({ stamps: 4 }, all));
  // Every number of stamps has its hall.
  for (let n = 0; n <= 4; n++) {
    assert.ok(ROOMS.temple.layers.some(({ stamps: s, name }) => s === n && name === `lantern${n}`));
  }
});

test('lights whoever stands by a lamp', () => {
  const air = { day: [200, 200, 200], night: [100, 100, 160], dayLamps: 0.5 };
  const lamps: Room['lamps'] = [[50, 40, 20, 20, 80, 40, 0]];
  assert.equal(lightAt([], air, 50, 50, 0), 0xc8c8c8);
  assert.equal(lightAt([], air, 50, 50, 1), 0x6464a0);
  assert.equal(lightAt(lamps, air, 50, 50, 1), 0xb48ca0);
  // Half as much by day.
  assert.equal(lightAt(lamps, air, 50, 50, 0), 0xf0dcc8);
});
