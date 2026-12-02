// Team rules (design/01_game_rules.md, "Teams"). Pure functions, no I/O.

export interface TeamTier {
  maxPlayers: number;
  teams: number;
}

export interface SeatTeam {
  teamId: number;
}

/** Team count for a player count, from the ascending tiers in game.config.json. */
export function teamCountForPlayers(tiers: readonly TeamTier[], playerCount: number): number {
  const tier = tiers.find((candidate) => playerCount <= candidate.maxPlayers) ?? tiers.at(-1);
  if (!tier) {
    throw new Error("teamTiers must not be empty");
  }
  return tier.teams;
}

/** Team for a new player: the team with the fewest members. Ties go to the lower team ID. */
export function assignTeam(seats: readonly SeatTeam[], teamCount: number): number {
  const counts = Array.from({ length: teamCount }, (_, index) => ({ id: index + 1, members: 0 }));
  for (const seat of seats) {
    const counted = counts[seat.teamId - 1];
    if (counted) {
      counted.members += 1;
    }
  }
  let best = counts[0];
  for (const candidate of counts) {
    if (best === undefined || candidate.members < best.members) {
      best = candidate;
    }
  }
  if (best === undefined) {
    throw new Error("teamCount must be at least 1");
  }
  return best.id;
}

/** Team IDs for players in join order, dealt round-robin so sizes differ by at most one. */
export function dealTeams(playerCount: number, teamCount: number): number[] {
  return Array.from({ length: playerCount }, (_, index) => (index % teamCount) + 1);
}
