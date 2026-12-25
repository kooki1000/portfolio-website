import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeAt, scrollFor, stretchEdges } from '../src/lib/place.ts';

// A head of 300, then three sections. A menu link lands each 24 below the top of the window.
const short = stretchEdges([324, 924, 1524], 2324);
const long = stretchEdges([424, 1424, 2224], 3224);

test('cuts the page into the head and a stretch for each section', () => {
  assert.deepEqual(short, [0, 300, 900, 1500, 2300]);
});

test('keeps the stretch and how far through it the reader is', () => {
  const place = placeAt(1200, short, 1600);
  assert.deepEqual(place, { stretch: 2, share: 0.5 });
  assert.equal(scrollFor(place, long, 2500), 1800);
});

test('lands a section where a menu link would', () => {
  assert.equal(scrollFor(placeAt(900, short, 1600), long, 2500), 1400);
});

test('stays at the top and at the foot of the page', () => {
  assert.equal(scrollFor(placeAt(0, short, 1600), long, 2500), 0);
  assert.equal(scrollFor(placeAt(1599, short, 1600), long, 2500), 2500);
});

test('never scrolls past the end of a page', () => {
  assert.equal(scrollFor({ stretch: 3, share: 0.9 }, long, 2500), 2500);
});
