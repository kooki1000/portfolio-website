/* What each person and thing says. The words come from src/content/game/. */
export interface Words {
  lines: Record<string, readonly string[]>;
  play: string;
  notNow: string;
  /** Ring the temple bell, and what it brings. */
  ring: string;
  bell: { day: readonly string[]; night: readonly string[] };
  dumplings: {
    ask: string;
    steamed: string;
    fried: string;
    afterSteamed: readonly string[];
    afterFried: readonly string[];
  };
}

/** Something a choice does besides being answered. */
export type Action = 'forget' | 'merge' | 'bell';

/** The mini-games that can be played so far. */
export const BUILT: readonly string[] = ['merge'];

export interface Choice {
  label: string;
  /** What is said in answer. May be nothing. */
  lines: readonly string[];
  action?: Action;
}

export interface Script {
  lines: readonly string[];
  /** Answers to pick from after the last line. */
  choices?: Choice[];
}

/**
 * The two dumpling sellers answer as one, a game's keeper offers to play and the temple has its
 * bell, which switches between day and night.
 */
export function scriptFor(
  key: string,
  words: Words,
  stamps = new Set<string>(),
  dark = false,
): Script {
  if (key === 'temple') {
    return {
      lines: words.lines.temple,
      choices: [
        { label: words.ring, lines: words.bell[dark ? 'day' : 'night'], action: 'bell' },
        { label: words.notNow, lines: [] },
      ],
    };
  }
  if (key === 'merge') {
    return {
      lines: words.lines[stamps.has(key) ? 'mergeWon' : key],
      choices: [
        { label: words.play, lines: [], action: 'merge' },
        { label: words.notNow, lines: [] },
      ],
    };
  }
  if (key === 'steamed' || key === 'fried') {
    const { ask, steamed, fried, afterSteamed, afterFried } = words.dumplings;
    return {
      lines: [ask],
      choices: [
        { label: steamed, lines: afterSteamed },
        { label: fried, lines: afterFried },
      ],
    };
  }
  // The two hidden lanterns look alike.
  const lines = words.lines[key.startsWith('lantern') ? 'lantern' : key];
  if (!lines) throw new Error(`Nothing to say for ${key}`);
  return { lines };
}
