import assert from 'node:assert/strict';
import test from 'node:test';
import { SECTION_IDS } from '../src/lib/sections.ts';
import { BRIDGE_X, Hero, NORTH_BANK_Y, SPOTS, type Walker } from '../src/lib/walk.ts';

/** Rows where a character's feet would be in the water. */
const inWater = (walker: Walker) => walker.y > NORTH_BANK_Y && walker.y < 213;

function walk(hero: Hero) {
  for (let steps = 0; hero.step(); steps++) {
    assert.ok(steps < 100, 'the walk never ends');
    if (inWater(hero.walker)) assert.equal(hero.walker.x, BRIDGE_X, 'walked into the water');
  }
}

test('walks between every pair of sections, crossing the water only at the bridge', () => {
  for (const from of SECTION_IDS) {
    for (const to of SECTION_IDS) {
      const hero = new Hero();
      hero.headTo(from);
      walk(hero);
      hero.headTo(to);
      walk(hero);
      const { x, y, face } = hero.walker;
      assert.deepEqual({ x, y, face }, SPOTS[to]);
    }
  }
});

test('can change destination part way', () => {
  const hero = new Hero();
  hero.headTo('beyond');
  for (let i = 0; i < 6; i++) hero.step();
  hero.headTo('contact');
  walk(hero);
  const { x, y } = hero.walker;
  assert.deepEqual({ x, y }, { x: SPOTS.contact.x, y: SPOTS.contact.y });
});
