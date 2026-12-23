import assert from 'node:assert/strict';
import test from 'node:test';
import { viewFor } from '../src/game/logic/view.ts';

/** Common laptop windows: CSS width, CSS height and device pixel ratio. */
const WINDOWS = [
  [1440, 900, 1],
  [1440, 780, 2],
  [1280, 720, 2],
  [1536, 730, 1.25],
  [1920, 960, 1],
  [2560, 1300, 1],
  [1367, 769, 2],
  [1279, 719, 1.5],
] as const;

test('draws each art pixel as a whole number of device pixels', () => {
  for (const [w, h, dpr] of WINDOWS) {
    const { pixel, zoom } = viewFor(w, h, dpr);
    assert.ok(Number.isInteger(pixel), `${w} x ${h}`);
    assert.equal(zoom * dpr, pixel);
  }
});

test('makes the canvas a whole number of CSS pixels', () => {
  for (const [w, h, dpr] of WINDOWS) {
    const { width, height, zoom } = viewFor(w, h, dpr);
    for (const length of [width * zoom, height * zoom]) {
      assert.ok(Math.abs(length - Math.round(length)) < 1e-6, `${w} x ${h} at ${dpr}: ${length}`);
    }
  }
});

test('covers the window and shows close to the designed area', () => {
  for (const [w, h, dpr] of WINDOWS) {
    const { width, height, zoom } = viewFor(w, h, dpr);
    assert.ok(width * zoom >= w && height * zoom >= h, `${w} x ${h} leaves a gap`);
    assert.ok(width >= 360 && width <= 660, `${w} x ${h} shows ${width} across`);
    assert.ok(height >= 220 && height <= 420, `${w} x ${h} shows ${height} down`);
  }
});

test('shows exactly three screen pixels per art pixel on a 1440 x 900 screen', () => {
  assert.deepEqual(viewFor(1440, 900, 1), { pixel: 3, width: 480, height: 300, zoom: 3 });
});
