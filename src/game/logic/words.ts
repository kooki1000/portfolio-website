/* Taking over the words of another language. The game's parts hold on to the words they were given,
   or to a branch of them, so the new ones are written into the same objects. */

const isBranch = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export function takeOver(words: object, next: object) {
  const target = words as Record<string, unknown>;
  for (const [key, value] of Object.entries(next)) {
    const old = target[key];
    if (isBranch(old) && isBranch(value)) takeOver(old, value);
    else target[key] = value;
  }
}
