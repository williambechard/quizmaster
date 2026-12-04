import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UITeamBars } from "./UITeamBars";

describe("UITeamBars", () => {
  it("lists every team with the tallest score first", () => {
    window.matchMedia = (() => ({ matches: true })) as unknown as typeof window.matchMedia;
    render(
      <UITeamBars
        teams={[
          { teamId: 1, name: "Red Rockets", colorToken: "team-1", roundPoints: 50, total: 100 },
          { teamId: 2, name: "Blue Bolts", colorToken: "team-2", roundPoints: 10, total: 300 },
        ]}
      />,
    );
    const names = screen.getAllByText(/Rockets|Bolts/).map((node) => node.textContent);
    expect(names[0]).toContain("Blue Bolts");
    expect(names[1]).toContain("Red Rockets");
  });
});
