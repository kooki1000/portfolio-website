import assert from 'node:assert/strict';
import test from 'node:test';
import { SECTION_IDS } from '../src/lib/sections.ts';
import { BRIDGE_X, NORTH_BANK_Y, Party, SPOTS, type Walker } from '../src/lib/walk.ts';

/** Rows where a character's feet would be in the water. */
const inWater = (walker: Walker) => walker.y > NORTH_BANK_Y && walker.y < 213;

function walk(party: Party) {
  for (let steps = 0; party.step(); steps++) {
    assert.ok(steps < 100, 'the walk never ends');
    for (const member of party.members) {
      if (inWater(member)) assert.equal(member.x, BRIDGE_X, 'walked into the water');
    }
  }
}

test('walks between every pair of sections, crossing the water only at the bridge', () => {
  for (const from of SECTION_IDS) {
    for (const to of SECTION_IDS) {
      const party = new Party();
      party.headTo(from);
      walk(party);
      party.headTo(to);
      walk(party);
      const [hero] = party.members;
      assert.deepEqual({ x: hero.x, y: hero.y, face: hero.face }, SPOTS[to]);
    }
  }
});

test('can change destination part way', () => {
  const party = new Party();
  party.headTo('beyond');
  for (let i = 0; i < 6; i++) party.step();
  party.headTo('contact');
  walk(party);
  const [hero] = party.members;
  assert.deepEqual({ x: hero.x, y: hero.y }, { x: SPOTS.contact.x, y: SPOTS.contact.y });
});
