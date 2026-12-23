# Portfolio website

A personal site with two pages: an information page and a small walk-around game, Lantern Town. The game is being built.

## Run it

Needs Node 22.23.4 or newer (`.nvmrc` has the version used to build it).

```sh
npm install
npm run dev
```

The information page is at `http://localhost:4321/` and the game at `http://localhost:4321/game/`.

## Change the wording

Edit `en.yaml` and `ja.yaml` in `src/content/info/` (information page) or `src/content/game/` (game). No code changes are needed.

## Redraw the town

The game's art and the town plan are written by scripts. Run them after changing anything in `tools/art/`:

```sh
pip install -r tools/art/requirements.txt
python3 -B tools/art/build.py
```

## Checks

| Command                 | What it does                                                            |
| ----------------------- | ----------------------------------------------------------------------- |
| `npm run verify`        | Formatting, lint, type checks and tests. Also runs before every commit. |
| `npm run format`        | Fixes formatting                                                        |
| `npm run lint:fix`      | Fixes what the linter can                                               |
| `npm run build`         | Builds the static site into `dist/`                                     |
| `npm run preview`       | Serves the built site                                                   |
| `npm run e2e`           | Browser tests of the game page                                          |
| `npm run build:preview` | A copy of the game page to share privately, in `dist-preview/`          |

The first time on a new machine, run `npx playwright install chromium` before `npm run e2e`.

## Package override

`package.json` forces `css-what` 8.1.0 or newer. Astro's SVG optimizer, `svgo` 4.1.0, still asks for
7.x, which `npm audit` reports as vulnerable. Remove the override once an `svgo` release depends on a
fixed version.

## More

- [Tech stack and structure](docs/tech-stack.md)
- [Design guide](docs/design-guide.md)
- [Lantern Town, the game's setting](docs/town.md)
