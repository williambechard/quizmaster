import { render, screen } from "@testing-library/react";
import type { RoundView } from "@quiz/shared";
import { describe, expect, it } from "vitest";
import { UIQuestionPanel } from "./UIQuestionPanel";

const round: RoundView = {
  roundNumber: 2,
  totalRounds: 5,
  kind: "multiple_choice",
  text: "Which planet is closest to the Sun?",
  options: ["Venus", "Mercury"],
  timeLimitSeconds: 20,
  deadlineMs: Date.now() + 20_000,
  serverNowMs: Date.now(),
  answersOpenAtMs: Date.now(),
  questionShownAtMs: Date.now(),
  paused: false,
};

describe("UIQuestionPanel", () => {
  it("shows the question and its options, and the round progress", () => {
    render(<UIQuestionPanel round={round} />);
    expect(screen.getByRole("heading", { name: round.text })).toBeInTheDocument();
    expect(screen.getByText("Mercury")).toBeInTheDocument();
    expect(screen.getByText("2 / 5")).toBeInTheDocument();
  });
});
