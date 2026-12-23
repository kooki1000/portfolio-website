/* Wish Lanterns' goal, sky and wind, to tune without touching the rules. Places are in art pixels
   from the middle of the sky, speeds in art pixels a second and times in seconds. */
export const WISH = {
  /** The sky the lanterns fly in. tools/art/wish.py draws it at the same size. */
  sky: { width: 180, height: 200 },
  /** Where a lantern is let go from. */
  start: { x: 0, y: 56 },
  /** Lanterns in a round. */
  lanterns: 5,
  /** Wish tags hung in the sky. */
  tags: 12,
  /** Tags to catch in one round for the stamp. */
  goal: 6,
  /** Points for the first tag a lantern catches. Each further one on the same flight adds as many. */
  points: 10,
  /** Points for each lantern not needed, when every tag has been caught. */
  spare: 50,
  /** How near a tag's middle a lantern's middle must pass, across and up and down. */
  reach: { x: 11, y: 14 },
  /** The shortest pull that lets a lantern go, and the longest that counts. */
  pull: { min: 6, max: 50 },
  /** The speed each art pixel of pull gives. */
  power: 3.2,
  /** How quickly the air takes over from the pull. */
  drag: 1.3,
  /** How fast a lantern rises once the air has it. */
  rise: 30,
  /**
   * The wind blows in three layers, parted at these heights. Each has a speed between `min` and `max`,
   * to the left or the right. The lowest is half as strong, sheltered by the hill.
   */
  wind: { parts: [-45, 10], min: 10, max: 28, blend: 16 },
  /** How far ahead the dotted line shows a flight. */
  preview: 1.8,
};
