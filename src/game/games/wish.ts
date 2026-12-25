/* Connects Wish Lanterns to the town. */
import { WISH } from '../data/wish.ts';
import type { Point } from '../logic/collision.ts';
import { roundTune } from '../logic/round.ts';
import { WishScene } from '../scenes/wish.ts';
import { createWishPanel } from '../ui/wish-panel.ts';
import type { GameHost, MiniGame } from './types.ts';

export interface WishTests {
  /** Let go of a pull measured in art pixels. */
  release(x: number, y: number): void;
  advance(seconds: number): void;
  reset(seed: number): void;
  state(): ReturnType<WishScene['state']>;
}

export function createWishGame(windows: HTMLElement, host: GameHost): MiniGame {
  const panel = createWishPanel(windows);
  /** The best before the round in play, which its closing tune goes by. */
  let before = 0;
  /** Where a pull began. */
  let press: Point | null = null;

  const scene = new WishScene({
    away: () => host.away(),
    calm: () => host.calm(),
    sound: (name, pitch) => host.sound(name, pitch),
    changed(score, caught, left) {
      panel.change(score, host.score('wish', score), caught, left, host.stamped('wish'));
    },
    won() {
      if (host.award('wish')) panel.stamp(scene.state().caught);
    },
    over(score, caught) {
      const cleared = caught === WISH.tags;
      host.sound(roundTune({ score, best: before, met: caught >= WISH.goal, cleared }));
      const best = host.score('wish', score);
      panel.over(score, best, caught === WISH.tags, host.stamped('wish'));
    },
  });

  panel.again.addEventListener('click', () => {
    panel.playAgain();
    before = host.score('wish', 0);
    scene.reset();
  });

  /** Put the pull away without letting anything go. */
  function drop() {
    press = null;
    scene.pull(null);
  }
  // The browser can take the pointer away mid-pull, as when a second finger lands. After an
  // ordinary release this finds nothing left to put away.
  document.addEventListener('lostpointercapture', drop);

  // The pull can begin anywhere in the sky or around it: only how far and which way count.
  const pullTo = (at: Point) => ({ x: at.x - press!.x, y: at.y - press!.y });

  const tests: WishTests = {
    release: (x, y) => scene.release({ x, y }),
    advance: (seconds) => scene.advance(seconds),
    reset: (seed) => scene.reset(seed),
    state: () => scene.state(),
  };

  return {
    scene,
    open() {
      before = host.score('wish', 0);
      panel.show(host.stamped('wish'));
    },
    close() {
      drop();
      panel.hide();
    },
    reword: () => panel.reword(),
    down(at) {
      press = at;
    },
    move(at) {
      if (press) scene.pull(pullTo(at));
    },
    up(at) {
      if (!press) return;
      scene.release(pullTo(at));
      press = null;
    },
    tests,
  };
}
