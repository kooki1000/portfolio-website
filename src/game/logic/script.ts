/* What each person and thing says. The words come from src/content/game/. */
export interface Words {
  lines: Record<string, readonly string[]>;
  play: string;
  notNow: string;
  /** What is said of the secrets, and how many are found. */
  secrets: { count: string; whale: string; horse: string; ray: string; rocket: string };
  /** What some townsfolk say first, once the festival has come. */
  afterwards?: Partial<Record<string, string>>;
  /** Ring the temple bell, and what it brings: by the time it is rung to. */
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

/** The mini-games that can be played so far. Each has its entry in games/index.ts. */
export const BUILT = ['merge', 'spark', 'koi', 'wish'] as const;
export type GameKey = (typeof BUILT)[number];

export const isBuilt = (key: string): key is GameKey => (BUILT as readonly string[]).includes(key);

/** Something a choice does besides being answered. */
export type Action = 'forget' | 'argue' | GameKey;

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

/** The two dumpling sellers answer as one, and a game's keeper offers to play. */
export function scriptFor(
  key: string,
  words: Words,
  stamps = new Set<string>(),
  festive = false,
  paired = false,
): Script {
  // A keeper says something else once their stamp is won, under the key with "Won" after it.
  if (isBuilt(key)) {
    return {
      lines: words.lines[stamps.has(key) ? `${key}Won` : key],
      choices: [
        { label: words.play, lines: [], action: key },
        { label: words.notNow, lines: [] },
      ],
    };
  }
  if (key === 'steamed' || key === 'fried') {
    const { ask, steamed, fried, afterSteamed, afterFried } = words.dumplings;
    return {
      lines: [ask],
      choices: [
        { label: steamed, lines: afterSteamed, action: 'argue' },
        { label: fried, lines: afterFried, action: 'argue' },
      ],
    };
  }
  // A hidden lantern says something else once both have been touched, under its key with "Won".
  const lines = words.lines[paired && key.startsWith('lantern') ? `${key}Won` : key];
  if (!lines) throw new Error(`Nothing to say for ${key}`);
  const news = festive ? words.afterwards?.[key] : undefined;
  return { lines: news ? [news, ...lines] : lines };
}
