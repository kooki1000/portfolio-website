/* What a mini-game gives the town, and what the town gives it. */
import type Phaser from 'phaser';
import type { SoundName } from '../data/sound.ts';
import type { Point } from '../logic/collision.ts';

export interface GameHost {
  /** Whether the game must wait, as when its window is too small. */
  away(): boolean;
  /** Whether to leave out what only moves for show. */
  calm(): boolean;
  stamped(key: string): boolean;
  /** Whether the festival has been had. */
  festive(): boolean;
  /** Win the game's stamp. False if the visitor had it already. */
  award(key: string): boolean;
  /** Take in a score, keep it if it is the best so far, and give back the best. */
  score(key: string, score: number): number;
  /** Play a sound, unless sound is off, with every pitch multiplied by `pitch`. */
  sound(name: SoundName, pitch?: number): void;
}

export interface MiniGame {
  /** Its scene, whose key is the game's. The town starts and stops it. */
  scene: Phaser.Scene;
  /** Put up the windows the game draws in HTML, and take them away. */
  open(): void;
  close(): void;
  /** Write again, in the page's new language, what the script has written in those windows. */
  reword?(): void;
  /* The pointer on the screen, measured in art pixels from its middle. */
  move?(at: Point): void;
  down?(at: Point): void;
  up?(at: Point): void;
  click?(at: Point): void;
  /** What the browser tests may do, found at window.lanternTown[key]. */
  tests: object;
}
