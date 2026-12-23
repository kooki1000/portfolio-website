import assert from 'node:assert/strict';
import test from 'node:test';
import { LANDING, OPENING } from '../src/game/data/opening.ts';
import { faceOf, moodOf } from '../src/game/logic/guest.ts';
import { heightAt, Opening, quakeAt } from '../src/game/logic/opening.ts';

test('plays its five scenes in turn, and ends', () => {
  const opening = new Opening();
  opening.start();
  const seen: string[] = [];
  let ended = 0;
  for (let i = 0; i < 1000 && opening.running; i++) {
    if (seen.at(-1) !== opening.scene) seen.push(opening.scene);
    if (opening.advance(0.1)) ended++;
  }
  assert.deepEqual(seen, ['ready', 'shake', 'arrive', 'stall', 'feed']);
  assert.equal(ended, 1);
  assert.ok(!opening.running);
});

test('goes on when asked, but not by a double click, and can be skipped', () => {
  const opening = new Opening();
  opening.start();
  assert.ok(!opening.next(), 'a press as a scene begins is let go');
  assert.equal(opening.scene, 'ready');
  for (const key of ['shake', 'arrive', 'stall', 'feed']) {
    opening.advance(0.5);
    assert.ok(!opening.next());
    assert.equal(opening.scene, key);
  }
  opening.advance(0.5);
  assert.ok(opening.next(), 'going on from the last scene ends it');
  assert.ok(!opening.running);

  opening.start();
  assert.equal(opening.scene, 'ready');
  opening.skip();
  assert.ok(!opening.running);
});

test('lets night fall only on the last scene', () => {
  const opening = new Opening();
  opening.start();
  for (const scene of OPENING) {
    assert.equal(opening.scene, scene.key);
    assert.equal(opening.level(false), 0);
    opening.advance(0.5);
    if (scene.key !== 'feed') opening.next();
  }
  assert.ok(opening.level(false) > 0 && opening.level(false) < 1);
  opening.advance(2);
  assert.equal(opening.level(false), 1);
});

test('holds still for a visitor who wants less motion', () => {
  for (const { key } of OPENING) {
    for (let time = 0; time < 6; time += 0.1) {
      assert.deepEqual(quakeAt(key, time, true), { x: 0, y: 0 });
    }
  }
  assert.equal(heightAt(0, true), 0);
  const opening = new Opening();
  opening.start();
  assert.deepEqual(opening.view(true), OPENING[0].to);
  assert.deepEqual(opening.view(false), OPENING[0].from);
});

test('brings the Big Guest down and shakes the ground as they land', () => {
  assert.ok(heightAt(0, false) > 200);
  assert.ok(heightAt(LANDING / 2, false) < heightAt(0, false));
  assert.equal(heightAt(LANDING, false), 0);
  assert.notDeepEqual(quakeAt('arrive', LANDING + 0.1, false), { x: 0, y: 0 });
  assert.deepEqual(quakeAt('arrive', LANDING + 1, false), { x: 0, y: 0 });
});

test('cheers the Big Guest up with each course', () => {
  assert.deepEqual(
    [0, 1, 2, 3].map((filled) => moodOf(filled, false)),
    ['hungry', 'better', 'happy', 'full'],
  );
  assert.equal(moodOf(0, true), 'full', 'once the festival has come they have had their fill');
  assert.equal(faceOf('hungry', 0), 'droopy');
  assert.equal(faceOf('hungry', 4.5), 'sigh');
  assert.equal(faceOf('full', 4.5), 'full');
});
