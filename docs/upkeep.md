# Upkeep

## Releasing

Cloudflare builds every push to `main` and keeps the result as a new version. What visitors see does not change until that version is deployed.

1. In the Cloudflare dashboard, open Workers & Pages, then `portfolio-website`, then Deployments.
2. Find the new version in the version history and deploy it.

To go back, choose Rollback on an earlier version in the same place.

This depends on the build's deploy command being `npx wrangler versions upload` (the Worker's Settings, then Builds). With `npx wrangler deploy`, every push would be published at once. A version upload also leaves domains and addresses as they are, so a change to those in `wrangler.jsonc` needs `npx wrangler triggers deploy`.

To look at a change before releasing it, run `npm run build` and then `npm run preview`. Versions
have no preview address of their own, because an old address would go on serving files since removed
from the site. Turning preview addresses on again brings the old ones back too.

## The site's address

The address is https://kokiukai.com, set as `site` in `astro.config.mjs`. The canonical and `hreflang`
links and the pictures for shared links are written with it.

These are set in the Cloudflare dashboard, not in this repository:

- A redirect rule that sends www.kokiukai.com to kokiukai.com.
- Always Use HTTPS, with TLS 1.2 as the oldest version allowed.
- DNSSEC, and records (SPF, DKIM, DMARC) saying that the domain sends no email. Change those records before using an address at kokiukai.com.
- Web Analytics, the visitor counter. Cloudflare adds its script to the pages.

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
