/* Connects One-Spark Fireworks to the town. */
import { SPARK } from '../data/spark.ts';
import { roundTune } from '../logic/round.ts';
import { placeSky } from '../logic/spark.ts';
import { SparkScene } from '../scenes/spark.ts';
import { createSparkPanel } from '../ui/spark-panel.ts';
import type { GameHost, MiniGame } from './types.ts';

export interface SparkTests {
  /** Begin the round of this seed. */
  restart(seed: number): void;
  /** Strike the spark at a place measured from the top left of the sky. */
  strike(x: number, y: number): void;
  advance(seconds: number): void;
  state(): ReturnType<SparkScene['state']>;
}

export function createSparkGame(windows: HTMLElement, host: GameHost): MiniGame {
  const panel = createSparkPanel(windows);
  /** The best before the round in play, which its closing tune goes by. */
  let before = 0;
  /** Where the sky was put, and the screen it was put on. */
  let placed: { screen: string; at: { x: number; y: number } } | undefined;
  const scene: SparkScene = new SparkScene({
    away: () => host.away(),
    calm: () => host.calm(),
    sound: (name, pitch) => host.sound(name, pitch),
    place(width, height) {
      const { zoom } = scene.scale;
      // The window's own size counts too, since the menu's shape follows it.
      const screen = `${width} ${height} ${zoom} ${window.innerWidth} ${window.innerHeight}`;
      // The windows are only measured again when the screen changes, not at every frame.
      if (placed?.screen !== screen) {
        const { score, menu } = panel.windows(zoom);
        // The wooden frame has to stay clear of the windows too.
        const { sky, frame } = SPARK;
        const framed = { width: sky.width + frame * 2, height: sky.height + frame * 2 };
        const at = placeSky({ width, height }, framed, score, menu);
        placed = { screen, at: { x: at.x + frame, y: at.y + frame } };
      }
      return placed.at;
    },
    changed: (lit) => panel.change(lit, host.score('spark', lit)),
    reached() {
      if (host.award('spark')) panel.stamp();
    },
    over(lit) {
      const cleared = lit === SPARK.shells;
      host.sound(roundTune({ score: lit, best: before, met: lit >= SPARK.goal, cleared }));
      panel.over(lit, host.stamped('spark'));
    },
  });
  windows.querySelector('[data-spark-over] [data-again]')!.addEventListener('click', () => {
    panel.again();
    before = host.score('spark', 0);
    scene.reset();
  });
  const tests: SparkTests = {
    restart: (seed) => scene.reset(seed),
    strike: (x, y) => scene.strike(x, y),
    advance: (seconds) => scene.advance(seconds),
    state: () => scene.state(),
  };

  return {
    scene,
    open() {
      placed = undefined;
      before = host.score('spark', 0);
      panel.show(host.stamped('spark'));
    },
    close: () => panel.hide(),
    reword() {
      // The windows may be another size with other words.
      placed = undefined;
      panel.reword();
    },
    move: (at) => scene.aim(at.x, at.y),
    click: (at) => scene.press(at.x, at.y),
    tests,
  };
}
