// Team bonus winners (design/01_game_rules.md, "Team bonuses"). Pure functions. Ties give
// every tied team the award (decision 7 in plan 003). Randomness comes from an injected source.

export interface AnswerRecord {
  playerId: string;
  teamId: number;
  answered: boolean;
  correct: boolean;
  elapsedMs: number;
  timeLimitMs: number;
}

export interface TeamTotal {
  teamId: number;
  total: number;
}

function winnersOf(
  scores: readonly { teamId: number; value: number }[],
  pick: "min" | "max",
): number[] {
  if (scores.length === 0) {
    return [];
  }
  const target =
    pick === "min"
      ? Math.min(...scores.map((score) => score.value))
      : Math.max(...scores.map((score) => score.value));
  return scores.filter((score) => score.value === target).map((score) => score.teamId);
}

/** Team with the lowest average answer time across the window. Teams with no answers are skipped. */
export function fastestFingersWinners(records: readonly AnswerRecord[]): number[] {
  const byTeam = new Map<number, number[]>();
  for (const record of records.filter((candidate) => candidate.answered)) {
    byTeam.set(record.teamId, [...(byTeam.get(record.teamId) ?? []), record.elapsedMs]);
  }
  const averages = [...byTeam.entries()].map(([teamId, times]) => ({
    teamId,
    value: times.reduce((sum, time) => sum + time, 0) / times.length,
  }));
  return winnersOf(averages, "min");
}

/**
 * Team with the most wrong answers given inside the confidence window (the first part of the
 * timer). Nobody wins when no team has a confident wrong answer.
 */
export function mostConfidentlyIncorrectWinners(
  records: readonly AnswerRecord[],
  windowFraction: number,
): number[] {
  const counts = new Map<number, number>();
  for (const record of records) {
    const confident =
      record.answered && !record.correct && record.elapsedMs <= record.timeLimitMs * windowFraction;
    if (confident) {
      counts.set(record.teamId, (counts.get(record.teamId) ?? 0) + 1);
    }
  }
  const scores = [...counts.entries()].map(([teamId, value]) => ({ teamId, value }));
  const winners = winnersOf(scores, "max");
  return scores.length > 0 && Math.max(...scores.map((score) => score.value)) > 0 ? winners : [];
}

/** Team in last place at a checkpoint. Nobody wins when every team is level. */
export function comebackWinners(totals: readonly TeamTotal[]): number[] {
  if (totals.length === 0) {
    return [];
  }
  const values = totals.map((team) => team.total);
  if (Math.min(...values) === Math.max(...values)) {
    return [];
  }
  return winnersOf(
    totals.map((team) => ({ teamId: team.teamId, value: team.total })),
    "min",
  );
}

/** Teams where every member answered correctly in this round. */
export function teamStreakQualifiers(records: readonly AnswerRecord[]): number[] {
  const byTeam = new Map<number, AnswerRecord[]>();
  for (const record of records) {
    byTeam.set(record.teamId, [...(byTeam.get(record.teamId) ?? []), record]);
  }
  return [...byTeam.entries()]
    .filter(
      ([, members]) =>
        members.length > 0 && members.every((member) => member.answered && member.correct),
    )
    .map(([teamId]) => teamId);
}
