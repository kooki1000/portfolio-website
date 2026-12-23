# Tech stack

Decided on 22 December 2026. The information page is built with placeholder text. The game page is not started, and nothing is hosted yet.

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
| `src/lib/walk.ts` | Where the characters stand for each section and how they get there |
| `src/scripts/info-page.ts` | Follows the scroll position |
| `src/assets/art/` | Pixel art |
| `tests/` | Checks that the characters only cross the water at the bridge |

## Languages

- English at `/` and Japanese at `/ja/`.
- A visible toggle on both pages opens the same page in the other language.
- No automatic redirect based on the browser's language.
- Each version points to the other with `hreflang` tags. They need full addresses, so they are written only when the build has `SITE_URL` set to the domain.
- Simplified and Traditional Chinese may come later. They need a second font (see the [design guide](design-guide.md#type)).

## Being found on Google

The information page must show up when a recruiter searches the owner's name.

- All of its text is real HTML in the page, never drawn on a canvas.
- The site has its own domain.
- The owner's name appears in both English and Japanese.
- The site and the owner's LinkedIn profile link to each other.

These help, but no ranking is guaranteed.

## How each page runs

**Information page:** static HTML and CSS. The scene is a 480 × 300 PNG scaled ×3 with `image-rendering: pixelated`, under one translucent layer. Windows are plain HTML and CSS. The walking characters are small elements using sprite sheets, moved by a timer and aimed by the scroll position. It needs no canvas, WebGL or game engine.

**Game page:** a Phaser canvas. Dialogue boxes are drawn in HTML over the canvas, so Japanese and Chinese text stays sharp and translations live with the rest of the text.

## Workflow

Claude writes the code, and the owner directs and reviews it.

1. The site is built in parts, as the owner asks for them. The owner says explicitly when something should change.
2. Each part is developed on its own branch, in small commits.
3. ESLint, Prettier, the type check and the tests run before each commit. Each step gets its own commit, with the owner as co-author unless they say otherwise.
4. A pull request comes with a preview link to try on a laptop and a phone.
5. Merging publishes the change, and happens only after the owner approves.

The owner had the first build of the information page committed straight to `main`. So when hosting is set up, a push to `main` must not publish on its own without their approval.

The repository is private. The owner works on a Mac, so `.gitignore` covers macOS system files.

## Still open

- The domain name, to be chosen once the site is finished.
- How the game shows technical skill. The town and its mini-games are described in [town.md](town.md).
