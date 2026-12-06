import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UITeamBars } from "./UITeamBars";

describe("UITeamBars", () => {
  it("lists every team with the tallest score first", () => {
    window.matchMedia = (() => ({ matches: true })) as unknown as typeof window.matchMedia;
    render(
      <UITeamBars
        seed={1}
        teams={[
          {
            teamId: 1,
            name: "Red Rockets",
            color: "team-1",
            emblem: "emblem-1",
            roundPoints: 50,
            answerPoints: 50,
            bonusPoints: 0,
            total: 100,
          },
          {
            teamId: 2,
            name: "Blue Bolts",
            color: "team-2",
            emblem: "emblem-2",
            roundPoints: 10,
            answerPoints: 10,
            bonusPoints: 0,
            total: 300,
          },
        ]}
      />,
    );
    const names = screen.getAllByText(/Rockets|Bolts/).map((node) => node.textContent);
    expect(names[0]).toContain("Blue Bolts");
    expect(names[1]).toContain("Red Rockets");
  });
});
