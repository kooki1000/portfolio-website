/* The town's seven secrets: which have been found, and what sets each one off. */
import type { Point } from './collision.ts';

export const SECRETS = ['boat', 'lanterns', 'cats', 'whale', 'chimes', 'argue', 'star'] as const;
export type Secret = (typeof SECRETS)[number];

/**
 * The two lanterns tucked out of the way, by the keys of their spots: tech on the hill and business
 * in the grove.
 */
export const HIDDEN: readonly string[] = ['lanternA', 'lanternB'];
/** What is lit, besides the two themselves, once both have been touched. */
export const PAIR = 'lanterns';

/** How a hidden lantern shines: barely, dimly once touched, and fully once both have been. */
export function shineOf(key: string, lit: ReadonlySet<string>): 'hidden' | 'touched' | 'found' {
  if (lit.has(PAIR)) return 'found';
  return lit.has(key) ? 'touched' : 'hidden';
}
/** How long to stand still by the pond before the whale passes, in seconds. */
const STILL = 5;
/** How often the star in the water is clicked before the rocket goes. */
const CLICKS = 3;

/** Something to be seen in town when a secret is set off. */
export type SetPiece =
  | { kind: 'dive' | 'ray' | 'whale' | 'horse' | 'rocket' | 'argue' | 'twinkle' }
  | { kind: 'swing'; chime: number };

/** Whether (x, y) is on the bank of the pond, given as [x, y, across, down] from its middle. */
export function byPond({ x, y }: Point, [cx, cy, rx, ry]: readonly number[]) {
  return ((x - cx) / (rx + 45)) ** 2 + ((y - cy) / (ry + 45)) ** 2 < 1;
}

export class Secrets {
  readonly found: Set<Secret>;
  /** The hidden lanterns touched so far. */
  readonly lanterns: Set<string>;
  private clicks = 0;
  private still = 0;
  /** Whether the whale has been by since the visitor last moved. */
  private passed = false;

  constructor(found: readonly string[] = [], lanterns: readonly string[] = []) {
    this.found = new Set(SECRETS.filter((secret) => found.includes(secret)));
    this.lanterns = new Set(HIDDEN.filter((key) => lanterns.includes(key)));
  }

  /** What using something in town sets off. */
  use(key: string): SetPiece[] {
    if (key === 'boat') {
      this.found.add('boat');
      return [{ kind: 'dive' }];
    }
    if (key === 'cats') this.found.add('cats');
    if (HIDDEN.includes(key)) {
      this.lanterns.add(key);
      if (this.found.has('lanterns') || this.lanterns.size < HIDDEN.length) return [];
      this.found.add('lanterns');
      return [{ kind: 'ray' }];
    }
    if (key.startsWith('chime')) {
      const chime = Number(key.slice(5));
      // The third tone, mǎ, sounds like the word for a horse.
      if (chime !== 2) return [{ kind: 'swing', chime }];
      this.found.add('chimes');
      return [{ kind: 'swing', chime }, { kind: 'horse' }];
    }
    if (key === 'star') {
      if (++this.clicks < CLICKS) return [{ kind: 'twinkle' }];
      this.clicks = 0;
      this.found.add('star');
      return [{ kind: 'twinkle' }, { kind: 'rocket' }];
    }
    return [];
  }

  /** A side is picked at the dumpling stalls. */
  argue(): SetPiece[] {
    this.found.add('argue');
    return [{ kind: 'argue' }];
  }

  /**
   * Time passing in town. Standing still by the pond for long enough brings the whale past, once
   * until the stillness is broken.
   */
  wait(seconds: number, still: boolean, pond: boolean): SetPiece[] {
    if (!still) {
      this.still = 0;
      this.passed = false;
      return [];
    }
    this.still += seconds;
    if (this.passed || this.still < STILL || !pond) return [];
    this.passed = true;
    this.found.add('whale');
    return [{ kind: 'whale' }];
  }
}
