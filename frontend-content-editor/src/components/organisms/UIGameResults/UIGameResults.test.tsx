import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UIGameResults } from "./UIGameResults";

describe("UIGameResults", () => {
  it("shows team and player totals", () => {
    render(
      <UIGameResults
        teams={[{ teamName: "Red", finalRank: 1, teamPoints: 420 }]}
        players={[{ displayName: "Ana", points: 180, correctCount: 6, bestStreak: 3 }]}
      />,
    );
    expect(screen.getByRole("heading", { name: "Teams" })).toBeInTheDocument();
    expect(screen.getByText("Red")).toBeInTheDocument();
    expect(screen.getByText("420")).toBeInTheDocument();
    expect(screen.getByText("Ana")).toBeInTheDocument();
    expect(screen.getByText("180")).toBeInTheDocument();
  });
});
