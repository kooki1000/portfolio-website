/* Greedy Koi's goal and odds, to tune without touching the rules. */
export const KOI = {
  /** Buckets in a round. Each ends when it is banked or tipped over. */
  buckets: 6,
  /** Koi to bank in a round for the stamp. */
  goal: 10,
  /**
   * The chance that the next cast brings the turtle, by the koi already in the bucket. An empty
   * bucket is safe, and the last number holds for any fuller one.
   */
  risk: [0, 0.04, 0.09, 0.15, 0.22, 0.3, 0.39, 0.48, 0.58],
  /** The turtle's mood turns worse from each of these chances up. */
  moods: [0.08, 0.2, 0.36],
};
