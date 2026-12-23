import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BREAK, phrases } from '../src/lib/phrases.ts';

const lines = ['game', 'info'].flatMap((page) =>
  readFileSync(new URL(`../src/content/${page}/ja.yaml`, import.meta.url), 'utf8').split('\n'),
);

test('marks where a Japanese line may break, and leaves other text alone', () => {
  assert.equal(phrases('町の地図を開く').replaceAll(BREAK, '|'), '町の|地図を|開く');
  assert.equal(phrases('The scroll reads 箸, 橋, 端.'), 'The scroll reads 箸, 橋, 端.');
});

test('changes nothing but the marks', () => {
  for (const line of lines) assert.equal(phrases(line).replaceAll(BREAK, ''), line);
});

test('keeps the town’s name and a few other words whole', () => {
  assert.ok(phrases('上から見た「提灯のまち」では').includes('「提灯のまち」'));
  assert.ok(phrases('鉄瓶がしゅんしゅん鳴っています').includes('しゅんしゅん'));
});

test('starts no line with a small letter, a closing mark or a wide space', () => {
  for (const line of lines)
    assert.doesNotMatch(phrases(line), /\u200b[ぁぃぅぇぉっゃゅょー、。！？」…\u3000]/);
});
