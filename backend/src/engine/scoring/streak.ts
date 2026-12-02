// Streak tracking and multipliers (design/01_game_rules.md, "Streak multiplier"). Pure functions.

export interface MultiplierStep {
  correctInRow: number;
  multiplier: number;
}

export function nextStreak(current: number, correct: boolean): number {
  return correct ? current + 1 : 0;
}

/** The multiplier for a streak: the highest step reached, capped at maxMultiplier. */
export function multiplierFor(
  streak: number,
  steps: readonly MultiplierStep[],
  maxMultiplier: number,
): number {
  let multiplier = 1;
  for (const step of [...steps].sort((a, b) => a.correctInRow - b.correctInRow)) {
    if (streak >= step.correctInRow) {
      multiplier = step.multiplier;
    }
  }
  return Math.min(multiplier, maxMultiplier);
}
