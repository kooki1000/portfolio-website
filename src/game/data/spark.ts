/* One-Spark Fireworks' goals and odds, to tune without touching the rules. Lengths are in art
   pixels and times in seconds. */
export const SPARK = {
  /** The patch of sky the shells drift in, around the middle of the screen. */
  sky: { width: 240, height: 160 },
  /** How wide the wooden frame around the sky is drawn. */
  frame: 8,
  /** How many shells are in the sky. */
  shells: 36,
  /** Lighting this many in one go earns the stamp. */
  goal: 30,
  /** A shell drifts this fast, at the slowest and the fastest. */
  speed: [5, 12],
  /** How far a shell's own body reaches. */
  body: 3,
  /** How far the visitor's spark reaches, and how far a shell's burst does. */
  spark: 44,
  burst: 35,
  /** A burst opens, then holds, and both set off shells. Then it fades, which sets off none. */
  grow: 0.45,
  hold: 1.3,
  fade: 0.5,
};
