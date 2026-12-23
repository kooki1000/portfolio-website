/* The mini-games that can be played. To add one, write games/<key>.ts, list it here and add its key
   to BUILT in logic/script.ts. The town does the rest. */
import type { GameKey } from '../logic/script.ts';
import { createMergeGame, type MergeTests } from './merge.ts';
import type { GameHost, MiniGame } from './types.ts';

/** What each game offers the browser tests. */
export interface GameTests {
  merge: MergeTests;
}

export const createGames = (root: HTMLElement, host: GameHost): Record<GameKey, MiniGame> => ({
  merge: createMergeGame(root, host),
});
