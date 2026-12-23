/* Lantern Merge's goals and odds, to tune without touching the rules. Sizes are numbered from
   0, the smallest. The lanterns' widths come from their pictures (merge0 to merge5). */
export const MERGE = {
  /** Points for making each size. Size 0 is only ever handed out. */
  points: [0, 2, 5, 10, 20, 50],
  /** How often each of the small sizes is handed out. */
  drops: [5, 3, 2],
  /** Making this size sends it into the sky, which earns the stamp. */
  top: 5,
  /** Seconds a lantern may rest above the line before the table spills. */
  grace: 2,
  /** Seconds a new lantern is left alone before it counts against the line. */
  settle: 1.2,
  /** Seconds between one drop and the next. */
  pause: 0.45,
  /** The inside of the table, in art pixels, around its middle. */
  table: { width: 150, height: 165 },
  /** How far below the top of the table the line is drawn. */
  line: 14,
};
