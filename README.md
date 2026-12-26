# Koki Ukai's portfolio

I'm Koki Ukai (鵜飼 幸暉), a computer science student at The University of Hong Kong who is interested in how technology gets used in business.

This is the source of my personal website. I wanted it to show both my tech and business sides without looking like a template, so it is drawn as a 16-bit RPG at dusk: an information page you can scroll through, and a small town you can walk around. Both are in English and Japanese.

![The information page: my name and introduction beside a pixel-art temple](docs/images/readme/info.png)

## The information page

The page to read if you only have a minute. It covers my experience, awards, activities, projects, time with AFS, background and hobbies, with my CV to download.

As you scroll, a small hero walks down the town and stops at a landmark for each section. On a phone it becomes a single column.

## Lantern Town

It is the afternoon of the lantern festival, and a very big, very hungry guest has arrived. The dumpling stall can't keep up.

![Lantern Town at night: the hero by a bridge, near the hungry guest and a dumpling stall](docs/images/readme/town.png)

Walk around the town, talk to the people in it, go into six of its buildings and watch the day turn to night. There are five games to play:

| Game                | What you do                                                          |
| ------------------- | -------------------------------------------------------------------- |
| Dumpling stall      | Find the slowest step in the stall and help it, to feed the guest    |
| Lantern Merge       | Drop paper lanterns so that matching pairs join into bigger ones     |
| One-Spark Fireworks | Light one spark and set off as much of the sky as you can            |
| Greedy Koi          | Keep fishing, or bank your catch before a grumpy turtle tips it over |
| Wish Lanterns       | Float lanterns on the wind to catch wish tags                        |

| ![The dumpling stall, with the guest waiting to be fed](docs/images/readme/stall.png) | ![One-Spark Fireworks, with a chain of bursts across the sky](docs/images/readme/fireworks.png) |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |

The game is made for a laptop. Walk with the arrow keys, WASD or a click, press Enter to talk and M to open the map. There are also a few secrets to find.

## Built with

| Part            | Choice                                              |
| --------------- | --------------------------------------------------- |
| Site            | [Astro](https://astro.build), built to static files |
| Game            | [Phaser](https://phaser.io) 4 and TypeScript        |
| Pixel art       | Python scripts using Pillow                         |
| Music and sound | Web Audio, synthesized in the browser               |
| Tests           | Node's test runner and Playwright                   |
| Code quality    | ESLint, Prettier and Astro's type check             |

A few things that may be worth a look:

- **The art is code.** Scripts in `tools/art/` draw the buildings, characters and town plan, so there is no map editor.
- **There are no audio files.** The music and every sound effect are made from tones and noise as you play.
- **The game's rules are separate from its drawing.** They live in `src/game/logic/` as plain TypeScript, where they can be tested without a browser.
- **The information page is real HTML,** so search engines and screen readers can read it. Phaser loads only on the game page.
- **Changing language keeps your place,** in the middle of a page or in the middle of a game.

## Run it locally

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

## Project layout

```text
src/
  content/     all the wording, in en.yaml and ja.yaml
  components/  the parts of each page
  game/        the game: logic, scenes, windows and data
  pages/       the English pages, and ja/ for the Japanese ones
tools/         art scripts and other build helpers
tests/         rule tests, and browser tests in e2e/
docs/          design and technical notes
```

## Documentation

- [Tech stack and structure](docs/tech-stack.md)
- [Design guide](docs/design-guide.md)
- [Lantern Town](docs/town.md), [its interiors](docs/interiors.md) and [the dumpling stall](docs/stall.md)
- [Upkeep](docs/upkeep.md): going live, redrawing the art, browser tests and package overrides

## Contact

[LinkedIn](https://www.linkedin.com/in/koki-ukai) · [koki.ukai@connect.hku.hk](mailto:koki.ukai@connect.hku.hk)
