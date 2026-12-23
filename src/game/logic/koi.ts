/* The rules of Greedy Koi: each cast brings a koi or the turtle. Koi fill the bucket until the
   visitor banks them. The turtle tips the bucket over, and grows likelier as the bucket fills. */
import { random } from './random.ts';

export interface KoiSettings {
  buckets: number;
  goal: number;
  risk: readonly number[];
  moods: readonly number[];
}

export class KoiRules {
  /** Koi kept safe this round, which is the score. */
  banked = 0;
  /** Koi in the bucket, which the turtle can still tip back. */
  bucket = 0;
  /** Buckets not yet banked or tipped, counting the one in use. */
  left: number;
  private readonly settings: KoiSettings;
  private readonly draw: () => number;

  constructor(settings: KoiSettings, seed: number) {
    this.settings = settings;
    this.draw = random(seed);
    this.left = settings.buckets;
  }

  get over() {
    return this.left === 0;
  }

  /** The chance that the next cast brings the turtle. */
  get risk() {
    const { risk } = this.settings;
    return risk[Math.min(this.bucket, risk.length - 1)];
  }

  /** How cross the turtle is, from 0 up. */
  get mood() {
    return this.settings.moods.filter((from) => this.risk >= from).length;
  }

  /** Whether enough has been banked for the stamp. */
  get won() {
    return this.banked >= this.settings.goal;
  }

  /**
   * Cast the line. Says what came: a koi into the bucket, or the turtle, which tips it over and
   * takes `lost` koi with it. Null once the round is over. A roll under the risk is the turtle.
   */
  cast(roll = this.draw()): { turtle: false } | { turtle: true; lost: number } | null {
    if (this.over) return null;
    if (roll >= this.risk) {
      this.bucket++;
      return { turtle: false };
    }
    const lost = this.bucket;
    this.empty();
    return { turtle: true, lost };
  }

  /** Keep what is in the bucket. Returns how many, which is 0 if there was nothing to keep. */
  bank(): number {
    const kept = this.bucket;
    if (this.over || kept === 0) return 0;
    this.banked += kept;
    this.empty();
    return kept;
  }

  private empty() {
    this.bucket = 0;
    this.left--;
  }
}
