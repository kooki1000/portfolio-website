/* Where a Japanese line may break. Only Chromium can find the ends of phrases by itself, so they
   are marked when the site is built, for every browser alike. theme.css keeps the rest whole. */
import { loadDefaultJapaneseParser } from 'budoux';
import { BREAK } from './marks.ts';

/** The town's name, and words that BudouX would otherwise split. */
const WHOLE = [
  '「提灯のまち」',
  'もう一度',
  'もう一つ',
  'もうひとつ',
  'もう一回',
  'いくよう',
  '眠っておるはずじゃ',
  'ぐうぅ',
  'ぐつぐつ',
  'しゅんしゅん',
  'すぐ',
  'てんてこ舞い',
  'ととのい',
  'ぱかぱか',
  'はしご',
  'ぽかぽか',
  'もぬけの殻',
  'もどって',
  'やって来た',
  'ろうそく',
  'うかいこうき',
  'として',
  '1か月間',
  '食べ歩き',
  '一、二',
  '80か国以上',
  '割り振り',
  '一つ一つ',
  '一つ目',
  '落としてみる',
  '落ちたとたん',
  '大にぎわい',
  '女の子',
  '手がかり',
  '走り書き',
  '釣り人',
  '食いつき',
  '静まり返って',
  '知らんぷり',
  '舞い上がり',
  '一文字',
  '打ち間違い',
];

const parser = loadDefaultJapaneseParser();

/** The text with the ends of its phrases marked. Text without kana is not Japanese, and stays. */
export function phrases(text: string): string {
  if (!/[ぁ-ゖァ-ヺ]/.test(text)) return text;
  // A wide space goes at the end of a line, never at the start of the next.
  const ends = new Set(
    [...text.matchAll(/\u3000+/g)].map((space) => space.index + space[0].length),
  );
  let at = 0;
  for (const phrase of parser.parse(text)) {
    at += phrase.length;
    if (text[at] !== '\u3000') ends.add(at);
  }
  for (const word of WHOLE) {
    for (let from = text.indexOf(word); from >= 0; from = text.indexOf(word, from + 1)) {
      for (let i = from + 1; i < from + word.length; i++) ends.delete(i);
    }
  }
  ends.delete(text.length);
  return Array.from({ length: text.length }, (_, i) => (ends.has(i) ? BREAK : '') + text[i]).join(
    '',
  );
}
