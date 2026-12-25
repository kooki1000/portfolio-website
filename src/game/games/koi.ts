/* Connects Greedy Koi to the town. */
import { KOI } from '../data/koi.ts';
import { roundTune } from '../logic/round.ts';
import { KoiScene } from '../scenes/koi.ts';
import { createKoiPanel } from '../ui/koi-panel.ts';
import type { GameHost, MiniGame } from './types.ts';

export interface KoiTests {
  /** Decide the next cast: 0 brings the turtle, if it can come, and 1 a koi. */
  rig(roll: number): void;
  advance(seconds: number): void;
  state(): ReturnType<KoiScene['state']>;
}

export function createKoiGame(windows: HTMLElement, host: GameHost): MiniGame {
  const panel = createKoiPanel(windows);
  /** The best before the round in play, which its closing tune goes by. */
  let before = 0;
  const scene = new KoiScene({
    away: () => host.away(),
    calm: () => host.calm(),
    sound: (name, pitch) => host.sound(name, pitch),
    laid: (foot) => panel.fit(foot),
    kept(banked) {
      host.score('koi', banked);
      if (banked >= KOI.goal && host.award('koi')) panel.stamp();
    },
    busy: (busy) => panel.busy(busy),
    changed: (state, news) => panel.change(state, host.score('koi', state.banked), news),
    over(banked) {
      host.sound(roundTune({ score: banked, best: before, met: banked >= KOI.goal }));
      panel.over(banked, host.score('koi', banked));
    },
  });
  panel.cast.addEventListener('click', () => scene.cast());
  panel.bank.addEventListener('click', () => scene.bank());
  panel.again.addEventListener('click', () => {
    panel.closeOver();
    before = host.score('koi', 0);
    scene.reset();
  });
  const tests: KoiTests = {
    rig: (roll) => scene.rig(roll),
    advance: (seconds) => scene.advance(seconds),
    state: () => scene.state(),
  };

  return {
    scene,
    open() {
      before = host.score('koi', 0);
      panel.show(host.stamped('koi'));
    },
    close: () => panel.hide(),
    reword: () => panel.reword(),
    tests,
  };
}
