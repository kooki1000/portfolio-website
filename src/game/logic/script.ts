/* What each person and thing says. The words come from src/content/game/. */

export interface Words {
  lines: Record<string, readonly string[]>;
  dumplings: {
    ask: string;
    steamed: string;
    fried: string;
    afterSteamed: readonly string[];
    afterFried: readonly string[];
  };
}

export interface Script {
  lines: readonly string[];
  /** Answers to pick from after the last line, and what is said to each. */
  choices?: { label: string; lines: readonly string[] }[];
}

/** The two dumpling sellers answer as one. */
export function scriptFor(key: string, words: Words): Script {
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
