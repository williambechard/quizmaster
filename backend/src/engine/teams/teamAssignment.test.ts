import { describe, expect, it } from "vitest";
import { assignTeam, dealTeams, teamCountForPlayers } from "./teamAssignment";

const tiers = [
  { maxPlayers: 40, teams: 2 },
  { maxPlayers: 80, teams: 4 },
  { maxPlayers: 120, teams: 6 },
  { maxPlayers: 200, teams: 8 },
];

describe("teamCountForPlayers", () => {
  it.each([
    [0, 2],
    [2, 2],
    [40, 2],
    [41, 4],
    [80, 4],
    [81, 6],
    [120, 6],
    [121, 8],
    [200, 8],
  ])("%i players gives %i teams", (players, teams) => {
    expect(teamCountForPlayers(tiers, players)).toBe(teams);
  });

  it("throws when no tiers are configured", () => {
    expect(() => teamCountForPlayers([], 5)).toThrow();
  });
});

describe("assignTeam", () => {
  it("places a new player on the team with the fewest members", () => {
    const seats = [{ teamId: 1 }, { teamId: 1 }, { teamId: 2 }];
    expect(assignTeam(seats, 3)).toBe(3);
  });

  it("breaks ties with the lower team ID", () => {
    expect(assignTeam([], 4)).toBe(1);
  });
});

describe("dealTeams", () => {
  it("keeps team sizes within one of each other", () => {
    const teams = dealTeams(41, 4);
    const sizes = [1, 2, 3, 4].map((id) => teams.filter((team) => team === id).length);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
    expect(teams).toHaveLength(41);
  });
});
