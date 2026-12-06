// Team standings with competition ranking: equal totals share a rank (1, 1, 3).
import type { StandingRow } from "@quiz/shared";

export interface TeamScore {
  teamId: number;
  name: string;
  color: string;
  emblem: string;
  total: number;
}

export function rankStandings(teams: readonly TeamScore[]): StandingRow[] {
  const sorted = [...teams].sort((a, b) => b.total - a.total || a.teamId - b.teamId);
  return sorted.map((team) => ({
    teamId: team.teamId,
    name: team.name,
    color: team.color,
    emblem: team.emblem,
    total: team.total,
    // One plus the number of teams with a strictly higher total.
    rank: teams.filter((other) => other.total > team.total).length + 1,
  }));
}
