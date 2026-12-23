/* Starts the game on /game/ and /ja/game/. */
import Phaser from 'phaser';
import { TOWN } from './data/town.ts';
import { spotAt } from './logic/spots.ts';
import { viewFor } from './logic/view.ts';
import { facingTowards, NO_KEYS, Walker } from './logic/walker.ts';
import { TownScene } from './scenes/town.ts';
import { createHud } from './ui/hud.ts';
import { heldKeys } from './ui/keys.ts';

declare global {
  interface Window {
    /** For the browser tests. */
    lanternTown?: {
      hero(): { x: number; y: number; walking: boolean };
      walkTo(x: number, y: number): void;
      /** Run the walking on by this long at once, so that tests need not wait. */
      advance(seconds: number): void;
      /** Where a point of the town is on the screen, in CSS pixels. */
      onScreen(x: number, y: number): { x: number; y: number };
    };
  }
}

const root = document.querySelector<HTMLElement>('[data-game]')!;
const loading = root.querySelector<HTMLElement>('[data-loading]')!;
const failed = root.querySelector<HTMLElement>('[data-failed]')!;
const stage = root.querySelector<HTMLElement>('[data-canvas]')!;

function fail() {
  loading.hidden = true;
  failed.hidden = false;
  root.dataset.state = 'failed';
}

/** Call `changed` when the window moves to a screen of another pixel density. */
function watchDensity(changed: () => void) {
  matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener(
    'change',
    () => {
      changed();
      watchDensity(changed);
    },
    { once: true },
  );
}

function start() {
  const view = () => viewFor(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
  const first = view();
  const walker = new Walker(TOWN, TOWN.start[0], TOWN.start[1], 1);
  const keys = heldKeys();
  let zoom = first.zoom;
  let scroll = { x: 0, y: 0 };

  const hud = createHud(root, {
    onOpen: () => keys.clear(),
    onJump(game) {
      const [, , x, y] = TOWN.places.find(([key]) => key === game)!;
      // Turn to face whoever runs the game there.
      const [, folkX, folkY] = TOWN.folk.find((person) => person[4] === game)!;
      walker.jump(x, y, facingTowards(folkX - x, folkY - y));
    },
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: stage,
    width: first.width,
    height: first.height,
    backgroundColor: '#241a3c',
    pixelArt: true,
    banner: false,
    // Sounds will be short tones made in code, so Phaser's sound system is not needed.
    audio: { noAudio: true },
    scale: { mode: Phaser.Scale.NONE, zoom: first.zoom },
    scene: new TownScene(walker, {
      // The town holds still while the map is open.
      keys: () => (document.querySelector('dialog[open]') ? NO_KEYS : keys.current()),
      ready(picture) {
        loading.hidden = true;
        hud.ready(picture);
        root.dataset.state = 'ready';
      },
      fail,
      frame(x, y) {
        scroll = { x, y };
        hud.update(zoom, x, y, walker);
      },
    }),
  });

  const resize = () => {
    const next = view();
    zoom = next.zoom;
    // Resize first. resize() leaves the canvas's CSS size alone at a zoom of 1; setZoom() writes it.
    game.scale.resize(next.width, next.height);
    game.scale.setZoom(next.zoom);
  };
  window.addEventListener('resize', resize);
  watchDensity(resize);

  // Click to walk. Clicking a person or a thing walks up to it.
  stage.addEventListener('click', (event) => {
    (document.activeElement as HTMLElement | null)?.blur();
    const box = game.canvas.getBoundingClientRect();
    const x = (event.clientX - box.left) / zoom + scroll.x;
    const y = (event.clientY - box.top) / zoom + scroll.y;
    const target = spotAt(TOWN.spots, x, y) ?? { x, y };
    walker.walkTo(target.x, target.y);
  });

  window.lanternTown = {
    hero: () => ({ x: walker.x, y: walker.y, walking: walker.walking }),
    walkTo: (x, y) => walker.walkTo(x, y),
    advance(seconds) {
      for (let t = 0; t < seconds; t += 1 / 60) walker.update(1 / 60, NO_KEYS);
    },
    onScreen: (x, y) => ({ x: (x - scroll.x) * zoom, y: (y - scroll.y) * zoom }),
  };
}

try {
  start();
} catch (error) {
  console.error(error);
  fail();
}
