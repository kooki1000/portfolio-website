/* The dumpling stall's speeds, targets and timings, to tune without touching the rules. Speeds are
   in dumplings a second and times in seconds. */
import type { StallSettings } from '../logic/stall.ts';

export const STALL: StallSettings = {
  /** How long the stall runs once the bell is rung. */
  run: 15,
  /** Tries at each course before the guest yawns and it starts again. */
  rings: 3,
  /** Which step each card helps, and by how much. */
  cards: {
    secondSteamer: { step: 'steamer', adds: 1 },
    bigSteamer: { step: 'steamer', adds: 2 },
    tray: { step: 'helper', adds: 1 },
    closer: { step: 'helper', adds: 1 },
    secondCook: { step: 'cook', adds: 3 },
  },
  courses: [
    // The slow steamer.
    {
      speeds: { cook: 2, steamer: 1, helper: 2 },
      cards: ['secondSteamer'],
      picks: 1,
      target: 30,
      counter: 8,
    },
    // The problem moves.
    {
      speeds: { cook: 3, steamer: 1, helper: 2 },
      cards: ['bigSteamer', 'tray', 'closer', 'secondCook'],
      picks: 2,
      target: 45,
      counter: 8,
    },
    // The busy night. The counter is crowded, so that little can pile up and be caught up on later.
    {
      speeds: { cook: 3, steamer: 3, helper: 3 },
      cards: [],
      picks: 0,
      target: 33,
      counter: 3,
      trouble: { lasts: 5, speed: 1, help: 2 },
    },
  ],
};
