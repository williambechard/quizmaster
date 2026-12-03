// Random order for a game's questions (design/03_architecture.md, plan 007).
// Pure: the random source is passed in, so tests can fix the order.

/**
 * Returns a shuffled copy of `items` (Fisher-Yates). The input array is not changed.
 * `rng` returns a number in [0, 1). A source that always returns 0.999 keeps the original order.
 */
export function shuffleQuestions<T>(items: readonly T[], rng: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapWith = Math.floor(rng() * (index + 1));
    const current = result[index];
    result[index] = result[swapWith] as T;
    result[swapWith] = current as T;
  }
  return result;
}
