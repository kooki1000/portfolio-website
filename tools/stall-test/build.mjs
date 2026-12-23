// Builds the dumpling stall's test page as one file that can be shared privately.
// Run with "npm run build:stall". The result is dist-stall/index.html.
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));
const out = new URL('../../dist-stall/', import.meta.url);

await rm(out, { recursive: true, force: true });
const { output } = await build({
  root,
  configFile: false,
  logLevel: 'error',
  build: { outDir: fileURLToPath(out), modulePreload: { polyfill: false }, write: false },
});

// The script goes into the page itself, so that the page is one file.
const page = output.find((file) => file.fileName === 'index.html');
const [script, ...others] = output.filter((file) => file.type === 'chunk');
if (!page || !script || others.length) throw new Error('Expected one page and one script');
let html = String(page.source)
  // The bundler puts the script tag in the head. It goes to the end of the body instead.
  .replace(/\s*<script type="module"[^>]*><\/script>/, '');
html = html.replace(
  '</body>',
  () =>
    `<script type="module">${script.code.replaceAll('</script', '<\\/script')}</script>\n  </body>`,
);
await mkdir(out, { recursive: true });
await writeFile(new URL('index.html', out), html);
console.log('Test page written to dist-stall/index.html');
