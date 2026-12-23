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

/** Something a choice does besides being answered. */
export type Action = 'forget';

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
