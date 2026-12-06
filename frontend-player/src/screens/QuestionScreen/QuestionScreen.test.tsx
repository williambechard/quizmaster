import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { RoundView } from "@quiz/shared";
import { describe, expect, it, vi } from "vitest";
import { QuestionScreen } from "./QuestionScreen";

const round: RoundView = {
  roundNumber: 1,
  totalRounds: 3,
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

describe("QuestionScreen", () => {
  it("sends the chosen option and locks the screen once accepted", async () => {
    const onAnswer = vi.fn().mockResolvedValue(null);
    render(<QuestionScreen round={round} onAnswer={onAnswer} />);

    fireEvent.click(screen.getByRole("button", { name: "Mercury" }));

    await waitFor(() => expect(onAnswer).toHaveBeenCalledWith("Mercury"));
    expect(await screen.findByText("Locked in")).toBeInTheDocument();
  });

  it("shows a number field for numeric questions", () => {
    render(
      <QuestionScreen
        round={{ ...round, kind: "numeric", options: null, text: "How many bones?" }}
        onAnswer={vi.fn()}
      />,
    );
    expect(screen.getByRole("textbox")).toBeInTheDocument();
  });
});
