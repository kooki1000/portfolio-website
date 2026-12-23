// Builds a copy of the game page that can be published as a private preview, with nothing hosted.
// Phaser and the font load from public CDNs, so the copy holds only this project's own files.
// Run with "npm run build:preview". The result is in dist-preview/: index.html (English) and ja.html.
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'astro';

const root = new URL('../', import.meta.url);
const built = new URL('dist-preview/build/', root);
const out = new URL('dist-preview/', root);
const phaser = JSON.parse(
  await readFile(new URL('node_modules/phaser/package.json', root)),
).version;
const head = `<script type="importmap">{"imports":{"phaser":"https://cdn.jsdelivr.net/npm/phaser@${phaser}/dist/phaser.esm.min.js"}}</script>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DotGothic16&display=swap">`;
// Describes the preview to claude.ai, which hosts it.
const search = `<meta name="claude:search" content="An early build of Lantern Town, a small pixel-art festival town seen from above. It is a browser game for a laptop, in English and Japanese.">`;

await rm(out, { recursive: true, force: true });
await build({
  root: fileURLToPath(root),
  outDir: fileURLToPath(built),
  logLevel: 'error',
  vite: { build: { rolldownOptions: { external: ['phaser'] } } },
});

const assets = new URL('_astro/', built);
// claude.ai keeps names that start with "_" for itself, so the files move to files/.
await mkdir(new URL('files/', out), { recursive: true });
const used = new Set();

for (const [source, target] of [
  ['game/index.html', 'index.html'],
  ['ja/game/index.html', 'ja.html'],
]) {
  let html = await readFile(new URL(source, built), 'utf8');
  // Styles go into the page, without the rules for the self-hosted font files.
  for (const [link, name] of html.matchAll(/<link rel="stylesheet" href="\/_astro\/([^"]+)">/g)) {
    const css = await readFile(new URL(name, assets), 'utf8');
    html = html.replace(
      link,
      () => `<style>${css.replace(/@font-face\{[^}]*url\([^}]*\}/g, '')}</style>`,
    );
  }
  html = html
    .replace('</title>', () => `</title>\n${search}`)
    .replace('</head>', () => `${head}\n</head>`)
    .replace(/src="\/_astro\/([^"]+)"/g, (_, name) => (used.add(name), `src="files/${name}"`))
    .replaceAll('href="/game/"', 'href="index.html"')
    .replaceAll('href="/ja/game/"', 'href="ja.html"')
    // The information page is not part of the preview.
    .replace(/ href="\/(ja\/)?"/g, '')
    .replace(/<link rel="icon"[^>]*>/, '');
  await writeFile(new URL(target, out), html);
}

// The scripts, and the pictures they name.
const files = await readdir(assets);
for (const name of used) {
  let script = await readFile(new URL(name, assets), 'utf8');
  for (const file of files) {
    if (!script.includes(`/_astro/${file}`)) continue;
    script = script.replaceAll(`/_astro/${file}`, `files/${file}`);
    await copyFile(new URL(file, assets), new URL(`files/${file}`, out));
  }
  await writeFile(new URL(`files/${name}`, out), script);
}

await rm(built, { recursive: true });
console.log('Preview written to dist-preview/');
