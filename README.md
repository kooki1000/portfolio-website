# Koki Ukai's portfolio

My personal website, drawn as a 16-bit RPG at dusk. It has two parts, both in English and Japanese:

- **Information page:** my experience, projects, awards and interests.
- **Lantern Town:** a small festival town to walk around, with mini-games and a very hungry visitor to feed. It is made for a laptop.

![Lantern Town at night: the hero stands by a bridge, near a hungry guest and the dumpling stalls](public/share/game-en.png)

## How it's made

- [Astro](https://astro.build) builds a static site.
- [Phaser](https://phaser.io) and TypeScript run the game.
- Python scripts draw the pixel art.
- The music and sound effects are synthesized in the browser, so there are no audio files.

## Run it

You need Node 22.23.4 or a later LTS release (`.nvmrc` has the version used here).

```sh
npm install
npm run dev
```

Then open `http://localhost:4321/` for the information page, or `http://localhost:4321/game/` for the game.

| Command          | What it does                             |
| ---------------- | ---------------------------------------- |
| `npm run build`  | Builds the site into `dist/`             |
| `npm run verify` | Checks formatting, lint, types and tests |
| `npm run e2e`    | Runs the browser tests in Chromium       |

All the wording is in `en.yaml` and `ja.yaml` under `src/content/`, so changing text needs no code.

## More

- [Tech stack and structure](docs/tech-stack.md)
- [Design guide](docs/design-guide.md)
- [Lantern Town](docs/town.md), [its interiors](docs/interiors.md) and [the dumpling stall](docs/stall.md)
- [Upkeep](docs/upkeep.md): going live, redrawing the art, browser tests and package overrides
