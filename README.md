# Koki Ukai's portfolio

Hi, I'm Koki, a computer science student at The University of Hong Kong. This is the code for my personal website, [kokiukai.com](https://kokiukai.com), which is about me and what I've been working on.

The site looks like an old 16-bit RPG. It has an information page and a small game, both in English and Japanese.

![The information page: my name and introduction beside a pixel-art temple](docs/images/readme/info.png)

## Information page

This is the main page, with my experience, awards, activities, projects and background. My CV can be downloaded there too. As you scroll, a character walks through the town beside the text.

## Lantern Town

Lantern Town is a small town getting ready for its lantern festival. You can walk around, talk to people, go inside some of the buildings and play a few mini-games. It's made for a laptop, so it won't run on a phone.

![Lantern Town at night: the hero by a bridge, near a hungry guest and a dumpling stall](docs/images/readme/town.png)

| ![The dumpling stall mini-game](docs/images/readme/stall.png) | ![The fireworks mini-game](docs/images/readme/fireworks.png) |
| ------------------------------------------------------------- | ------------------------------------------------------------ |

## Built with

- **Website:** [Astro](https://astro.build)
- **Game:** [Phaser](https://phaser.io) and TypeScript
- **Pixel art:** Python and Pillow
- **Music and sound effects:** Web Audio API
- **Tests:** Node's test runner and Playwright

The pixel art is drawn by the scripts in `tools/art/`. The music and sound effects are generated in the browser, so the repo has no audio files.

## Run it locally

You need the Node version in `.nvmrc`.

```sh
npm install
npm run dev
```

The information page opens at `http://localhost:4321/` and the game at `http://localhost:4321/game/`.

| Command          | What it does                             |
| ---------------- | ---------------------------------------- |
| `npm run build`  | Builds the site into `dist/`             |
| `npm run verify` | Checks formatting, lint, types and tests |
| `npm run e2e`    | Runs the browser tests                   |

## Project structure

```text
src/content/     text for both pages, in English and Japanese
src/components/  page components
src/game/        the game
tools/           art scripts and build helpers
tests/           unit and browser tests
docs/            design and technical notes
```

## Docs

- [Tech stack](docs/tech-stack.md)
- [Design guide](docs/design-guide.md)
- [Lantern Town](docs/town.md), [building interiors](docs/interiors.md) and [dumpling stall](docs/stall.md)
- [Upkeep](docs/upkeep.md)
