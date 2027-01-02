import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BREAK, showMarks } from '../src/lib/marks.ts';
import { phrases } from '../src/lib/phrases.ts';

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
  assert.ok(phrases('打ち間違いや書き直しも').includes('打ち間違い'));
  assert.ok(phrases('送信を待たずに一文字ずつ').includes('一文字'));
});

test('starts no line with a small letter, a closing mark or a wide space', () => {
  for (const line of lines)
    assert.doesNotMatch(phrases(line), /\u200b[ぁぃぅぇぉっゃゅょー、。！？」…\u3000]/);
});

test('shows the marks in a page’s text, and leaves none in what is read out or copied', () => {
  const line = phrases('この「提灯」を見て');
  const page = `<title>${line}</title><p title="${line}" data-line="${line}"> ${line} </p>`;
  assert.equal(
    showMarks(page),
    `<title>この「提灯」を見て</title><p title="この「提灯」を見て" data-line="${line}"> ` +
      '<span>この<wbr><span class="whole">「提灯」を</span><wbr>見て</span> </p>',
  );
  const script = `<script type="application/json">{"a":"${line}"}</script>`;
  assert.equal(showMarks(script), script);
});

test('lets an English name inside brackets break at its spaces', () => {
  assert.equal(
    showMarks(`<p>${phrases('展示会「TOKYO DIGICONX 2026」の')}</p>`),
    '<p><span>展示会<wbr><span class="whole">「TOKYO</span> DIGICONX ' +
      '<span class="whole">2026」の</span></span></p>',
  );
});
