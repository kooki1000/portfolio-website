/* Connects Lantern Merge to the town. */
import { MergeScene } from '../scenes/merge.ts';
import { createMergePanel } from '../ui/merge-panel.ts';
import type { GameHost, MiniGame } from './types.ts';

export interface MergeTests {
  drop(x: number): void;
  advance(seconds: number): void;
  give(size: number): void;
  state(): ReturnType<MergeScene['state']>;
}

export function createMergeGame(windows: HTMLElement, host: GameHost): MiniGame {
  const panel = createMergePanel(windows);
  const scene = new MergeScene({
    away: () => host.away(),
    calm: () => host.calm(),
    sound: (name, pitch) => host.sound(name, pitch),
    changed: (score, next) => panel.change(score, host.score('merge', score), next),
    flew() {
      if (host.award('merge')) panel.stamp();
    },
    over: (score) => panel.over(score, host.score('merge', score)),
  });
  windows.querySelector('[data-over] [data-again]')!.addEventListener('click', () => {
    panel.again();
    scene.reset();
  });
  const tests: MergeTests = {
    drop: (x) => scene.drop(x),
    advance: (seconds) => scene.advance(seconds),
    give: (size) => scene.give(size),
    state: () => scene.state(),
  };

  return {
    scene,
    open: () => panel.show(host.stamped('merge')),
    close: () => panel.hide(),
    move: (at) => scene.aim(at.x),
    click: (at) => scene.drop(at.x),
    tests,
  };
}
