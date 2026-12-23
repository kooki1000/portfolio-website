import assert from 'node:assert/strict';
import test from 'node:test';
import { SECTION_IDS } from '../src/lib/sections.ts';
import {
  cameraAt,
  distanceAt,
  FACE,
  ROAD_X,
  ROUTE,
  scrollMarks,
  START,
  STOP_DISTANCES,
  STOPS,
  TOWN_HEIGHT,
  walkerAt,
} from '../src/lib/walk.ts';

const PLACES = [START, ...SECTION_IDS.map((id) => STOPS[id])];
const END = STOP_DISTANCES[STOP_DISTANCES.length - 1];
/* Section tops as on a laptop screen, on a page long enough for each to reach the top. */
const TOPS = [420, 740, 1280, 1700, 2030, 2360];
const MARKS = scrollMarks(TOPS, 2340);

/** Rows where a character's feet would be in the water. */
const inWater = (y: number) => y + 25 > 206 && y + 25 < 236;

test('crosses the water only on the road, which is where the bridge is', () => {
  for (let distance = 0; distance <= END; distance++) {
    const { x, y } = walkerAt(distance, false, true);
    if (inWater(y)) assert.equal(x, ROAD_X, 'walked into the water');
  }
});

test('walks in straight lines down the town', () => {
  for (let i = 1; i < ROUTE.length; i++) {
    const [from, to] = [ROUTE[i - 1], ROUTE[i]];
    assert.ok(from.x === to.x || from.y === to.y, 'walked diagonally');
    assert.ok(to.y >= from.y, 'walked back up');
  }
});

test('stands at the start, then at each landmark as its section lands at the top', () => {
  MARKS.forEach((mark, i) => {
    const { x, y, face } = walkerAt(distanceAt(mark, MARKS), false, false);
    assert.deepEqual({ x, y, face }, PLACES[i]);
  });
});

test('walks on with every scroll between two landmarks and never jumps', () => {
  let last = 0;
  for (let scroll = 0; scroll <= 2340; scroll++) {
    const distance = distanceAt(scroll, MARKS);
    assert.ok(distance >= last && distance - last < 2, `jumped at ${scroll}`);
    last = distance;
  }
  assert.equal(last, END);
  assert.ok(distanceAt(1, MARKS) > 0, 'the first scroll should already move');
});

test('keeps the marks apart and on the page when the last sections cannot reach the top', () => {
  const marks = scrollMarks(TOPS, 2000);
  assert.equal(marks.length, SECTION_IDS.length + 1);
  for (let i = 1; i < marks.length; i++) assert.ok(marks[i] - marks[i - 1] >= 120);
  assert.equal(marks[marks.length - 1], 2000);
  assert.equal(distanceAt(2000, marks), END);
});

test('faces the way of the scroll while walking', () => {
  const onRoad = (STOP_DISTANCES[2] + STOP_DISTANCES[3]) / 2;
  assert.equal(walkerAt(onRoad, false, true).face, FACE.down);
  assert.equal(walkerAt(onRoad, true, true).face, FACE.up);
});

test('keeps the view inside the town', () => {
  assert.equal(cameraAt(START.y, 330), 0);
  assert.equal(cameraAt(STOPS.tech.y, 300), STOPS.tech.y + 12 - 126);
  assert.equal(cameraAt(TOWN_HEIGHT, 300), TOWN_HEIGHT - 300);
});
