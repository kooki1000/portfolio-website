/* Starts the game on /game/ and /ja/game/. */
import Phaser from 'phaser';
import { viewFor } from './logic/view';
import { TownScene } from './scenes/town';

const root = document.querySelector<HTMLElement>('[data-game]')!;
const loading = root.querySelector<HTMLElement>('[data-loading]')!;
const failed = root.querySelector<HTMLElement>('[data-failed]')!;

function fail() {
  loading.hidden = true;
  failed.hidden = false;
  root.dataset.state = 'failed';
}

function start() {
  const view = () => viewFor(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
  const first = view();
  const ready = () => {
    loading.hidden = true;
    root.dataset.state = 'ready';
  };
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: root.querySelector<HTMLElement>('[data-canvas]')!,
    width: first.width,
    height: first.height,
    backgroundColor: '#241a3c',
    pixelArt: true,
    banner: false,
    // Sounds will be short tones made in code, so Phaser's sound system is not needed.
    audio: { noAudio: true },
    scale: { mode: Phaser.Scale.NONE, zoom: first.zoom },
    scene: new TownScene(ready, fail),
  });
  window.addEventListener('resize', () => {
    const next = view();
    // Resize first. resize() leaves the canvas's CSS size alone at a zoom of 1; setZoom() writes it.
    game.scale.resize(next.width, next.height);
    game.scale.setZoom(next.zoom);
  });
}

try {
  start();
} catch (error) {
  console.error(error);
  fail();
}
