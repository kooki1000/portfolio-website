/* The rules of Lantern Merge: what is handed out, what two lanterns become, the score and when the
   table spills. Where the lanterns are is for the physics, which tells these rules. */
import { random } from './random.ts';

export interface MergeSettings {
  points: readonly number[];
  drops: readonly number[];
  top: number;
  grace: number;
}

export class MergeRules {
  score = 0;
  over = false;
  /** The size in hand, and the one after it. */
  current: number;
  next: number;
  private readonly settings: MergeSettings;
  private readonly draw: () => number;
  /** How long the pile has stood above the line. */
  private above = 0;

  constructor(settings: MergeSettings, seed: number) {
    this.settings = settings;
    this.draw = random(seed);
    this.current = this.pick();
    this.next = this.pick();
  }

  /** How close the table is to spilling, from 0 to 1. */
  get danger() {
    return Math.min(1, this.above / this.settings.grace);
  }

  /** Let go of the lantern in hand and take up the next. Returns the size let go. */
  take(): number {
    const size = this.current;
    this.current = this.next;
    this.next = this.pick();
    return size;
  }

  /**
   * Two lanterns touch. Says what they become, or null if they stay as they are. A lantern of the
   * top size flies off.
   */
  join(a: number, b: number): { size: number; flies: boolean } | null {
    if (this.over || a !== b || a >= this.settings.top) return null;
    const size = a + 1;
    this.score += this.settings.points[size];
    return { size, flies: size === this.settings.top };
  }

  /** Time passes, with or without a resting lantern above the line. */
  watch(seconds: number, aboveLine: boolean) {
    if (this.over) return;
    this.above = aboveLine ? this.above + seconds : 0;
    if (this.above >= this.settings.grace) this.over = true;
  }

  private pick(): number {
    const { drops } = this.settings;
    let n = this.draw() * drops.reduce((sum, weight) => sum + weight, 0);
    const size = drops.findIndex((weight) => (n -= weight) < 0);
    return Math.max(0, size);
  }
}
