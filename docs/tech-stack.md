# Tech stack

Decided on 22 December 2026. The information page is built with placeholder text. The game page is being built in steps: so far the visitor can walk around the town, talk to it, go into six of its buildings, use its map, play its four mini-games and the dumpling stall, watch the day turn to night and end with the lantern festival. Nothing is hosted yet.

## Site structure

The site is two separate pages that share art and styling.

| Page | What it is |
| --- | --- |
| Information page | A static, mostly-text page about the owner, over a pixel-art scene |
| Game page | A small walk-around RPG that shows technical skill to technical and non-technical visitors |

The game does not run behind the information page. The information page links to it.

## Stack

| Part | Choice | Why |
| --- | --- | --- |
| Site framework | Astro | Mostly-text pages come out as plain HTML that Google can read, with a sub-path per language. It does not limit the layout. |
| Game | Phaser 4 with TypeScript | Covers animation, collision, camera, touch controls and moving between places. It loads on the game page only. |
| Text and languages | Markdown and small data files, one set per language, with no CMS | Wording changes don't touch design or code. |
| Hosting | Cloudflare, static hosting | Free for static files, offers preview links, and the domain can live there too. |
| Packages | npm | |
| Code quality | ESLint and Prettier with their Astro plugins, plus a type check | Set up from the first commit. |
| Tests | Node's test runner for the rules, Playwright for the game in a browser | The game's steps are checked without someone clicking through them. |
| Game art | Python with Pillow | Scripts draw the town and write its plan, so there is no map editor. |

Latest versions on 22 December 2026: Astro 7.5.3 (needs Node 22.23.4 or newer) and Phaser 4.3.0. Phaser 4 is a fairly new major version, so check its documentation while building.

### Alternatives considered

| Instead of | Alternative | Why not |
| --- | --- | --- |
| Astro | Next.js | Better known on a CV, but suited to apps with logins and databases. Its built-in language routing does not work with a static export. |
| Astro | Plain HTML with Vite | Every shared piece and every language page becomes manual work. |
| Phaser | Our own canvas code | Lighter, but more work and more room for bugs. |
| Phaser | Kaplay | Simpler, but has a smaller community. |

### When to revisit

- **Phaser:** drop it if the game turns out to be mostly menus or quizzes.
- **Astro:** reconsider if the information should ever sit on top of a running game, as one continuous world.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/content/info/en.yaml`, `ja.yaml` | All the wording of the information page. A missing or misspelled key fails the build. |
| `src/components/` | One file per part of the page. `InfoPage.astro` puts them together. |
| `src/styles/theme.css` | Colours, windows and type sizes from the design guide |
| `src/lib/walk.ts` | The hero’s walk down the town: how far they are at each scroll position, and where the view is |
| `src/scripts/info-page.ts` | Follows the scroll position |
| `src/assets/art/` | Pixel art |
| `src/content/game/en.yaml`, `ja.yaml` | All the wording of the game page |
| `src/components/game/` | The game page: the windows and dialogue drawn in HTML |
| `src/game/logic/` | The game's rules in plain TypeScript, with no Phaser, so they can be tested |
| `src/game/scenes/` | What Phaser draws: the town, the rooms, and one scene for each mini-game |
| `src/game/indoors.ts` | The way into a building and out again |
| `src/game/games/` | One file for each mini-game that connects it to the town: its windows, its pointer and its stamp |
| `src/game/ui/` | Keyboard input, dialogue, saving, name plates, the maps and what is drawn around a mini-game |
| `src/game/data/merge.ts` | Lantern Merge's goals and odds |
| `src/game/data/stall.ts` | The [dumpling stall](stall.md)'s speeds, targets and timings |
| `src/game/data/spark.ts` | One-Spark Fireworks' goals and odds |
| `src/game/data/wish.ts` | Wish Lanterns' goal and wind |
| `src/game/data/festival.ts` | The lantern festival's show and where it puts things |
| `src/game/data/koi-art.json` | Where each of Greedy Koi's pictures sits in its sheet. Written by `tools/art/koi.py`. |
| `src/game/data/day.ts`, `light.ts` | The timings of the festival day, and the look of each light |
| `src/game/data/sound.ts` | Every sound effect, as the tones and hiss it is made of. `src/game/ui/sound.ts` plays them. |
| `src/game/data/music.ts` | The music's notes and instruments. `src/game/ui/music.ts` plays them. |
| `src/game/data/town.json` | Where everything stands in the town. Written by the art scripts, so don't edit it by hand. |
| `src/game/data/rooms.json` | The doors, spots and solid areas of the six rooms. Written by `tools/art/rooms.py`. |
| `src/assets/game/` | The game's pixel art, also written by the art scripts |
| `tools/art/` | The scripts that draw the town and its rooms |
| `tools/preview.mjs` | Builds a copy of the game page that can be shared privately |
| `tools/stall-test/` | A plain-shapes page for trying the dumpling stall’s rules |
| `tests/` | Checks on the rules |
| `tests/e2e/` | Checks on the game page in a browser |

## Languages

- English at `/` and Japanese at `/ja/`. The game is at `/game/` and `/ja/game/`.
- A toggle on both pages opens the same page in the other language. In the game it is in Settings, which a globe marks.
- The game changes its words where it is, with no new page, so the music, a round of a game, a room and the opening all carry on. It fetches the other language's page and takes its words, then changes the address, and back and forward work. `src/game/ui/language.ts` does this. Where the other page cannot be fetched, the link is followed as usual.
- When adding words to the game page, mark the element that holds them `data-t`, or name its worded attributes in `data-t-attr`. Words the script writes must be written again in `changed` in `src/game/main.ts`. `tests/e2e/language.spec.ts` compares a changed page with a freshly loaded one.
- On the information page the other language opens where the reader was: in the same section, and as far through it, with no scrolling and no walk on the way. `src/lib/place.ts` holds how that place is kept.
- No automatic redirect based on the browser's language.
- The Japanese is written to read naturally to a native speaker, not translated line by line from the English.
- Each version points to the other with `hreflang` tags. They need full addresses, so they are written only when the build has `SITE_URL` set to the domain.
- Simplified and Traditional Chinese may come later. They need a second font (see the [design guide](design-guide.md#type)).

## Being found on Google

The information page must show up when a recruiter searches the owner's name.

- All of its text is real HTML in the page, never drawn on a canvas.
- The site has its own domain.
- The owner's name appears in both English and Japanese.
- The site and the owner's LinkedIn profile link to each other.

These help, but no ranking is guaranteed.

**Before going live:** build with `SITE_URL` set to the domain. Until then the pages have no canonical or `hreflang` links, and a shared link shows no picture. The build warns when it is missing.

## Wrong addresses

The build writes `404.html` and `ja/404.html`. Cloudflare shows the nearest one above the address asked for, so a wrong address under `/ja/` gets the Japanese page. Cloudflare Pages does this by itself. A Workers static site needs `assets.not_found_handling` set to `"404-page"`. Astro writes only the top `404.html` that way, so `astro.config.mjs` moves the Japanese one into place. The local preview server only knows the top one.

## Shared links

Every page says what to show for a link to it (Open Graph and Twitter card tags, in `src/layouts/BaseLayout.astro`). The pictures are in `public/share/`, 1200 × 630, one for each page and language, drawn from the built site by `npm run build:share`. The game has its own, since the owner's name appears nowhere in it.

## How each page runs

**Information page:** static HTML and CSS. The scene is a 480 × 300 PNG scaled ×3 with `image-rendering: pixelated`, under one translucent layer. Windows are plain HTML and CSS. The walking characters are small elements using sprite sheets, moved by a timer and aimed by the scroll position. It needs no canvas, WebGL or game engine.

**Game page:** a Phaser canvas that fills the window, sized so that each art pixel is a whole number of screen pixels. Dialogue boxes are drawn in HTML over the canvas, so Japanese and Chinese text stays sharp and translations live with the rest of the text. Lantern Merge stacks its lanterns with Phaser's Matter physics, stepped at a fixed rate so that a round plays the same on every screen. Night is one dark layer multiplied over the town. It is painted on a canvas the size of the view, with a pool of light at each lamp and window, and repainted only when the view or the light changes. Where a browser has no WebGL, Phaser draws the same picture on a 2D canvas, only without the lamp light on people indoors. The visit (where the visitor stands, their stamps and best scores, the secrets they have found and the time of day) is kept in the browser's local storage, so it stays on their own device. Sounds and music are made with the Web Audio API, not Phaser's sound system, which is switched off. Whether sound is on, and how high the music and effects are turned, are kept apart from the visit, so that starting over leaves them be.

## Workflow

Claude writes and reviews the code. The owner steps in whenever they want something changed, and that comes first.

1. The game is built to its end in steps, without waiting for the owner's approval at each one.
2. Each step is developed on its own branch, in small commits, with the owner as co-author unless they say otherwise.
3. Formatting, lint, the type check and the tests run before each commit. The browser tests run before a pull request is opened.
4. A second Claude session, which coordinates the project, reviews each pull request. It is merged once it passes.
5. Nothing goes live without the owner's approval. When hosting is set up, a push to `main` must not publish on its own.

Until there is hosting, the game is tried with `npm run dev`, or through a private preview page built with `npm run build:preview`. Links to try on a phone come with hosting.

The repository is private. The owner works on a Mac, so `.gitignore` covers macOS system files.

## Still open

- The domain name, to be chosen once the site is finished.
- How the game shows technical skill. The town and its mini-games are described in [town.md](town.md).
