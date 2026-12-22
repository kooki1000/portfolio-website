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

## More

- [Tech stack and structure](docs/tech-stack.md)
- [Design guide](docs/design-guide.md)
