import { render, screen } from "@testing-library/react";
import type { RevealView } from "@quiz/shared";
import { describe, expect, it } from "vitest";
import { UIRevealPanel } from "./UIRevealPanel";

const reveal: RevealView = {
  roundNumber: 3,
  totalRounds: 5,
  correctAnswer: "Mercury",
  answerCounts: { Venus: 1, Mercury: 3 },
  teams: [{ teamId: 1, name: "Red Rockets", colorToken: "team-1", roundPoints: 150, total: 300 }],
  checkpoint: true,
  standings: [{ teamId: 1, name: "Red Rockets", colorToken: "team-1", total: 300, rank: 1 }],
};

describe("UIRevealPanel", () => {
  it("shows the correct answer, team points, and standings at a checkpoint", () => {
    // Reduced motion makes the count-up instant, so the final numbers are shown at once.
    window.matchMedia = (() => ({ matches: true })) as unknown as typeof window.matchMedia;
    render(<UIRevealPanel reveal={reveal} />);
    expect(screen.getByText("Correct answer: Mercury")).toBeInTheDocument();
    const teamRow = document.querySelector(".ui-reveal-panel__teams li");
    expect(teamRow).toHaveTextContent("Red Rockets: +150 (300)");
    expect(screen.getByText("#1 Red Rockets: 300")).toBeInTheDocument();
  });
});
