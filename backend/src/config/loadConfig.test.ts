import { describe, expect, it } from "vitest";
import { loadConfig } from "./loadConfig";

describe("loadConfig", () => {
  it("loads and validates every data file", () => {
    const config = loadConfig();
    expect(config.teams.teams.length).toBeGreaterThanOrEqual(2);
    expect(config.game.teamTiers.at(-1)?.maxPlayers).toBe(200);
    expect(config.bonuses.bonuses.length).toBeGreaterThan(0);
    expect(Array.isArray(config.blocklist)).toBe(true);
  });
});
