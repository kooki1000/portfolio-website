/* What a round of a game is heard to end with. */

export interface Round {
  score: number;
  /** The best score before this round began. */
  best: number;
  /** Whether the round reached the goal the game gives its stamp for. */
  met: boolean;
  /** Whether there was nothing left to get. */
  cleared?: boolean;
}

/**
 * A long tune for clearing everything, a short happy one for reaching the goal or beating an earlier
 * best, and otherwise two plain notes.
 */
export function roundTune({ score, best, met, cleared }: Round): 'grand' | 'cheer' | 'done' {
  if (cleared) return 'grand';
  return met || (best > 0 && score > best) ? 'cheer' : 'done';
}
