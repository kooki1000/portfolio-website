/* What each person and thing says. The words come from src/content/game/. */
import type { Mood } from './guest.ts';

export interface Words {
  lines: Record<string, readonly string[]>;
  play: string;
  notNow: string;
  /** What is said of the secrets, and how many are found. */
  secrets: { count: string; whale: string; horse: string; ray: string; rocket: string };
  /** What some townsfolk say first, once the festival has come. */
  afterwards?: Partial<Record<string, string>>;
  /** What some say first while the Big Guest is hungry; `sellers` is for the two dumpling sellers. */
  about?: Partial<Record<string, string>>;
  /** What the Big Guest says, by how full they are. */
  guest: Record<Mood, readonly string[]>;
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

/** The four games around town, which each give a stamp. */
export const STAMPED = ['merge', 'spark', 'koi', 'wish'] as const;

/**
 * The mini-games that can be played. Each has its entry in games/index.ts. The dumpling stall gives no
 * stamp: it has its own lanterns.
 */
export const BUILT = [...STAMPED, 'stall'] as const;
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

/** The game offered at a spot. The dumpling stall is reached through the Big Guest. */
export const gameAt = (spot: string) => (spot === 'guest' ? 'stall' : spot);

/** The two dumpling sellers answer as one, and a game's keeper offers to play. */
export function scriptFor(
  key: string,
  words: Words,
  stamps = new Set<string>(),
  festive = false,
  mood: Mood = 'hungry',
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
  if (key === 'guest') {
    const lines = words.guest[mood];
    // The stall can be played from them once it is built.
    const stall = gameAt(key);
    if (!isBuilt(stall)) return { lines };
    return {
      lines,
      choices: [
        { label: words.play, lines: [], action: stall },
        { label: words.notNow, lines: [] },
      ],
    };
  }
  const waiting = mood === 'full' ? undefined : words.about;
  if (key === 'steamed' || key === 'fried') {
    const { ask, steamed, fried, afterSteamed, afterFried } = words.dumplings;
    return {
      lines: waiting?.sellers ? [waiting.sellers, ask] : [ask],
      choices: [
        { label: steamed, lines: afterSteamed, action: 'argue' },
        { label: fried, lines: afterFried, action: 'argue' },
      ],
    };
  }
  // A hidden lantern says something else once both have been touched, under its key with "Won".
  const lines = words.lines[paired && key.startsWith('lantern') ? `${key}Won` : key];
  if (!lines) throw new Error(`Nothing to say for ${key}`);
  const news = festive ? words.afterwards?.[key] : waiting?.[key];
  return { lines: news ? [news, ...lines] : lines };
}
