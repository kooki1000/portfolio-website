# Upkeep

## Set the address before going live

The domain is not chosen yet. Once it is, build with `SITE_URL` set to it, for instance in the host's build settings:

```sh
SITE_URL=https://your-domain npm run build
```

Once it is live, add the link at the top of the README and in the repository's About on GitHub.

Without it the site works, but search engines are not told which address is the real one or that the two languages belong together, and a shared link shows no picture. The build warns when it is missing.

## Redraw the pictures for shared links

The pictures in `public/share/` are what a chat or social app shows for a link to the site. They are drawn from the built site, so redraw them after changing its art, its windows, the name or line on the information page's first window, or the game's name and description:

```sh
npm run build:share
```

On a machine where Playwright's own Chromium is not installed, set `CHROMIUM_PATH` to one that is.

The screenshots in the README are separate, in `docs/images/readme/`. Retake them when the look changes.

## Redraw the town

The art of both pages and the game's town plan are written by scripts. Run them after changing anything in `tools/art/`:

```sh
pip install -r tools/art/requirements.txt
python3 -B tools/art/build.py
python3 -B tools/art/koi.py     # Greedy Koi's pictures
python3 -B tools/art/rooms.py   # the building interiors, after build.py
python3 -B tools/art/info_town.py  # the information page's town
```

## Other commands

| Command                 | What it does                                            |
| ----------------------- | ------------------------------------------------------- |
| `npm run format`        | Fixes formatting                                        |
| `npm run lint:fix`      | Fixes what the linter can                               |
| `npm run preview`       | Serves the built site                                   |
| `npm run e2e:browsers`  | The browser tests in Firefox and WebKit, Safari's engine |
| `npm run build:preview` | A copy of the game page to share privately              |
| `npm run build:stall`   | A page for trying the dumpling stall                    |

`npm run verify` also runs before every commit.

The first time on a new machine, run `npx playwright install chromium firefox webkit` before the
browser tests. On Linux without a screen, put `xvfb-run -a` in front of `npm run e2e:browsers`, or
Firefox has no WebGL to draw with.

## Package overrides

`package.json` forces newer versions of two packages under Astro's SVG optimizer, `svgo` 4.1.0,
because `npm audit` reports the versions it would get as vulnerable:

- `css-what` 8.1.0 or newer, where `svgo` asks for 7.x.
- `domutils` 4.1.0 or newer, where `css-select`, which `svgo` uses, asks for 3.x.

Remove each override once an `svgo` release depends on a fixed version.
