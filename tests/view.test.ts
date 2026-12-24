import assert from 'node:assert/strict';
import test from 'node:test';
import art from '../src/game/data/stall-art.json' with { type: 'json' };
import { clearOfBoxes, fitStall, STALL_ROOM, viewFor, type Box } from '../src/game/logic/view.ts';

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

test('draws the stall’s picture as big as its windows leave room for', () => {
  const fit = (w: number, h: number, dpr: number) =>
    fitStall(w, h, dpr, art.layout.size, viewFor(w, h, dpr).pixel);
  // Half as big again as the town's scale would draw it, with the side windows stacked.
  assert.deepEqual(fit(969, 790, 2), { pixel: 6, sides: 1 });
  assert.deepEqual(fit(1440, 780, 2), { pixel: 7, sides: 2 });
  assert.deepEqual(fit(1440, 900, 1), { pixel: 4, sides: 2 });
  // Too short to stack anything, so the windows stay where they were.
  assert.deepEqual(fit(720, 450, 1), { pixel: 2, sides: 2 });
});

test('never draws the stall smaller than the town, or over its windows where it grows', () => {
  const [wide, high] = art.layout.size;
  for (const [w, h, dpr] of WINDOWS) {
    const town = viewFor(w, h, dpr).pixel;
    const { pixel, sides } = fitStall(w, h, dpr, art.layout.size, town);
    assert.ok(pixel >= town, `${w} x ${h}`);
    if (pixel === town) continue;
    assert.ok((high * pixel) / dpr <= h - STALL_ROOM.foot - STALL_ROOM.edge, `${w} x ${h}`);
    assert.ok((wide * pixel) / dpr <= w - STALL_ROOM.side * sides, `${w} x ${h}`);
  }
});

test('moves a sign off what is in its way, up or down before sideways', () => {
  const screen = { width: 720, height: 450 };
  const sign = { width: 240, height: 44 };
  const corner: Box = { left: 24, top: 24, right: 280, bottom: 168 };
  const underfoot: Box = { left: 251, top: 176, right: 364, bottom: 223 };
  assert.deepEqual(clearOfBoxes({ x: 500, y: 300 }, sign, [corner, underfoot], screen), {
    x: 500,
    y: 300,
  });
  // Under the corner window is where the offer is, so it goes under that.
  assert.deepEqual(clearOfBoxes({ x: 200, y: 100 }, sign, [corner, underfoot], screen), {
    x: 200,
    y: 253,
  });
  // Nothing above or below clears a box from top to bottom, so it goes to the side.
  const wall: Box = { left: 0, top: 0, right: 300, bottom: 450 };
  assert.deepEqual(clearOfBoxes({ x: 200, y: 100 }, sign, [wall], screen), { x: 428, y: 100 });
  const all: Box = { left: 0, top: 0, right: 720, bottom: 450 };
  assert.equal(clearOfBoxes({ x: 200, y: 100 }, sign, [all], screen), undefined);
});
