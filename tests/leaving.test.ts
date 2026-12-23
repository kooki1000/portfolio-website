import assert from 'node:assert/strict';
import test from 'node:test';
import town from '../src/game/data/town.json' with { type: 'json' };
import type { Ground } from '../src/game/logic/collision.ts';
import { Leaving, type Edge } from '../src/game/logic/leaving.ts';
import { NO_KEYS, Walker, type Keys } from '../src/game/logic/walker.ts';

const ground = town as unknown as Ground;
const edge = town.edge as unknown as Edge;
const FRAME = 1 / 60;

/** Walk as the game does for a while, and count the times the visitor tries to leave. */
function hold(walker: Walker, leaving: Leaving, keys: Partial<Keys>, seconds: number) {
  const held = { ...NO_KEYS, ...keys };
  let tries = 0;
  for (let t = 0; t < seconds; t += FRAME) {
    walker.update(FRAME, held);
    if (leaving.tries(walker, held, walker.walking)) tries += 1;
  }
  return tries;
}

/** Where each road runs out, short of the forest, and the key that carries on. */
const ROADS: [string, number, number, Partial<Keys>][] = [
  ['west', 70, 334, { left: true }],
  ['east', 1080, 334, { right: true }],
  ['south', 576, 690, { down: true }],
];

test('notices a visitor who walks into the forest at the end of each road, once a try', () => {
  for (const [name, x, y, keys] of ROADS) {
    const walker = new Walker(ground, x, y, 0);
    const leaving = new Leaving(edge);
    assert.equal(hold(walker, leaving, keys, 2), 1, name);
    // Still held, it is the same try.
    assert.equal(hold(walker, leaving, keys, 1), 0, name);
    assert.equal(hold(walker, leaving, {}, 0.1), 0, name);
    assert.equal(hold(walker, leaving, keys, 0.1), 1, `${name} again`);
  }
});

test('says nothing to a visitor walking about inside the town', () => {
  const walker = new Walker(ground, town.start[0], town.start[1], 1);
  const leaving = new Leaving(edge);
  for (const keys of [{ up: true }, { down: true }, { left: true }, { right: true }]) {
    assert.equal(hold(walker, leaving, keys, 0.5), 0);
  }
  // Nor at the river, which is no way out.
  assert.equal(hold(new Walker(ground, 400, 430, 0), leaving, { down: true }, 2), 0);
});

test('notices a click past the edge once the visitor gets there', () => {
  const clicked = (x: number, y: number, fromX: number, fromY: number) => {
    const walker = new Walker(ground, fromX, fromY, 0);
    const leaving = new Leaving(edge);
    leaving.click({ x, y });
    walker.walkTo(x, y);
    return hold(walker, leaving, {}, 3);
  };
  assert.equal(clicked(5, 334, 100, 334), 1);
  assert.equal(clicked(1148, 334, 1050, 334), 1);
  assert.equal(clicked(576, 730, 576, 650), 1);
  assert.equal(clicked(100, 334, 160, 334), 0);
});

test('forgets a click past the edge when the keys take over', () => {
  const walker = new Walker(ground, 40, 334, 0);
  const leaving = new Leaving(edge);
  leaving.click({ x: 5, y: 334 });
  walker.walkTo(5, 334);
  assert.equal(hold(walker, leaving, { right: true }, 0.2), 0);
  assert.equal(hold(walker, leaving, {}, 0.5), 0);
});
