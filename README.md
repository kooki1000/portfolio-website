# Portfolio website

A personal site with two pages: an information page and, later, a small walk-around game.

## Run it

Needs Node 22.23.4 or newer (`.nvmrc` has the version used to build it).

```sh
npm install
npm run dev
```

## Change the wording

Edit `src/content/info/en.yaml` and `ja.yaml`. No code changes are needed.

## Checks

| Command            | What it does                                                     |
| ------------------ | ---------------------------------------------------------------- |
| `npm run verify`   | Formatting, lint and type checks. Also runs before every commit. |
| `npm run format`   | Fixes formatting                                                 |
| `npm run lint:fix` | Fixes what the linter can                                        |
| `npm run build`    | Builds the static site into `dist/`                              |
| `npm run preview`  | Serves the built site                                            |

## Package override

`package.json` forces `css-what` 8.1.0 or newer. Astro's SVG optimizer, `svgo` 4.1.0, still asks for
7.x, which `npm audit` reports as vulnerable. Remove the override once an `svgo` release depends on a
fixed version.

## More

- [Tech stack and structure](docs/tech-stack.md)
- [Design guide](docs/design-guide.md)
- [Lantern Town, the game's setting](docs/town.md)
