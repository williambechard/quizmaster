import { render, screen } from "@testing-library/react";
import type { PlayerResult, RevealView } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { describe, expect, it } from "vitest";
import { RevealScreen } from "./RevealScreen";

const reveal: RevealView = {
  roundNumber: 2,
  totalRounds: 5,
  correctAnswer: "Mercury",
  answerCounts: { Venus: 1, Mercury: 2 },
  teams: [
    {
      teamId: 1,
      name: "Red Rockets",
      color: "team-1",
      emblem: "emblem-1",
      roundPoints: 150,
      answerPoints: 150,
      bonusPoints: 0,
      total: 300,
    },
  ],
  checkpoint: false,
  standings: null,
};

const correct: PlayerResult = {
  roundNumber: 2,
  answered: true,
  correct: true,
  points: 150,
  streak: 1,
  multiplier: 1,
  previousMultiplier: 1,
  playerTotal: 300,
};

describe("RevealScreen", () => {
  it("shows a correct verdict, the points, and the team's round score", () => {
    render(<RevealScreen reveal={reveal} result={correct} teamId={1} />);
    expect(screen.getByRole("heading", { name: copy.game.correct })).toBeInTheDocument();
    expect(screen.getByText("150")).toBeInTheDocument();
    expect(screen.getByText(/Red Rockets: \+150/)).toBeInTheDocument();
  });

  it("says no answer was given when the player did not answer", () => {
    render(
      <RevealScreen
        reveal={reveal}
        result={{ ...correct, answered: false, correct: false, points: 0 }}
        teamId={1}
      />,
    );
    expect(screen.getByRole("heading", { name: copy.game.noAnswer })).toBeInTheDocument();
  });
});
