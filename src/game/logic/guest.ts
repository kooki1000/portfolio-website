/* How the Big Guest looks and feels: droopy while hungry, brighter after each course they are fed,
   then full and happy. */

/** The courses of dumplings it takes to fill them up. */
export const COURSES = 3;

export type Mood = 'hungry' | 'better' | 'happy' | 'full';

/** `filled` is the courses filled so far. Once the festival has come, they have had their fill. */
export function moodOf(filled: number, festive: boolean): Mood {
  if (festive || filled >= COURSES) return 'full';
  return (['hungry', 'better', 'happy'] as const)[Math.max(0, filled)];
}

/** The face to show, by its name in guest.png. A hungry guest sighs now and then. */
export function faceOf(mood: Mood, seconds: number) {
  if (mood === 'hungry') return seconds % 5 > 4 ? 'sigh' : 'droopy';
  return ({ better: 'brighter', happy: 'bright', full: 'full' } as const)[mood];
}
