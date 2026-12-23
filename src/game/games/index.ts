/* The mini-games that can be played. To add one, write games/<key>.ts, list it here and add its key
   to BUILT in logic/script.ts. Its HTML goes in one element marked data-game-ui="<key>", which is
   where it looks for its windows. The town does the rest. */
import type { GameKey } from '../logic/script.ts';
import { createKoiGame, type KoiTests } from './koi.ts';
import { createMergeGame, type MergeTests } from './merge.ts';
import { createSparkGame, type SparkTests } from './spark.ts';
import { createStallGame, type StallTests } from './stall.ts';
import type { GameHost, MiniGame } from './types.ts';
import { createWishGame, type WishTests } from './wish.ts';

/** What each game offers the browser tests. */
export interface GameTests {
  merge: MergeTests;
  spark: SparkTests;
  koi: KoiTests;
  wish: WishTests;
  stall: StallTests;
}

export function createGames(root: HTMLElement, host: GameHost): Record<GameKey, MiniGame> {
  /** Each game is given its own windows, so that none can pick up another's. */
  const windows = (key: GameKey) => root.querySelector<HTMLElement>(`[data-game-ui="${key}"]`)!;
  return {
    merge: createMergeGame(windows('merge'), host),
    spark: createSparkGame(windows('spark'), host),
    koi: createKoiGame(windows('koi'), host),
    wish: createWishGame(windows('wish'), host),
    stall: createStallGame(windows('stall'), host),
  };
}
