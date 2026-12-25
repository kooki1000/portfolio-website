/* Connects the dumpling stall to the town. */
import { STALL } from '../data/stall.ts';
import { StallScene, type StallState } from '../scenes/stall.ts';
import { createStallPanel } from '../ui/stall-panel.ts';
import type { GameHost, MiniGame } from './types.ts';

export interface StallTests {
  state(): StallState;
  /** Move the stall on, so that a test need not wait for it. */
  advance(seconds: number): void;
}

/** The score each course's lanterns are kept as. */
export const courseScore = (course: number) => `stall${course + 1}`;

export function createStallGame(windows: HTMLElement, host: GameHost): MiniGame {
  const scene: StallScene = new StallScene({
    away: () => host.away(),
    calm: () => host.calm(),
    sound: (name, pitch) => host.sound(name, pitch),
    courses: () => STALL.courses.map((_, i) => host.score(courseScore(i), 0)),
    covered: () => panel.covered(),
    beside: () => panel.beside(),
    laid: (left, top, zoom) => panel.laid(left, top, zoom),
    changed: (state) => panel.change(state),
    ended(result) {
      if (result.kind === 'filled') host.score(courseScore(result.course), result.lanterns);
      panel.end(result);
    },
  });
  const panel = createStallPanel(windows, {
    place: (card) => scene.place(card),
    takeBack: (card) => scene.takeBack(card),
    send: (step) => scene.send(step),
    point: (card, held) => scene.point(card, held),
    ring: () => scene.ring(),
    begin: (course) => scene.begin(course),
    rehearse: () => scene.rehearse(),
    // Kept with the scores: 1 once the guide has been followed or skipped.
    guided: () => host.score('stallGuide', 0) > 0,
    guideDone: () => host.score('stallGuide', 1),
    festive: () => host.festive(),
  });
  const tests: StallTests = {
    state: () => scene.state(),
    advance: (seconds) => scene.advance(seconds),
  };

  return {
    scene,
    open: () => panel.show(),
    close: () => panel.hide(),
    reword: () => panel.reword(),
    tests,
  };
}
