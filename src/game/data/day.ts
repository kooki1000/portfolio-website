/* The festival day: how long it takes, and what moves it on. */

export const DAY = {
  /** Seconds into the day when evening and then night begin. */
  evening: 27,
  night: 68,
  /** When it is as dark as it gets. The day stays there. */
  end: 90,
  /** How far each stamp moves the clock on, in seconds. */
  stamp: 45,
  /** How long a switch from afternoon to night takes on screen, in seconds. */
  fade: 2.5,
} as const;
