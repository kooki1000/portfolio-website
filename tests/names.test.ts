import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

/* The owner's name belongs on the information page and nowhere in the game. */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

/** Every part of the name, in each language the information page writes it in. */
const names = ['en', 'ja'].flatMap((lang) => {
  const page = read(`src/content/info/${lang}.yaml`);
  const written = [/^name: (.+)$/m, /^nameAlt:\n\s+text: (.+)$/m].map((at) => page.match(at)![1]);
  return written.flatMap((name) => name.toLowerCase().split(' '));
});

const GAME = ['src/content/game', 'src/components/game', 'src/game', 'src/pages'];

test('keeps the owner’s name out of the game', () => {
  assert.ok(names.length >= 4);
  const files = GAME.flatMap((folder) =>
    readdirSync(new URL(`../${folder}`, import.meta.url), { recursive: true, encoding: 'utf8' })
      .filter((file) => /\.(ts|astro|yaml|json)$/.test(file))
      .map((file) => `${folder}/${file}`),
  );
  for (const file of files) {
    const text = read(file).toLowerCase();
    for (const name of names) assert.ok(!text.includes(name), `${file} holds part of the name`);
  }
});
