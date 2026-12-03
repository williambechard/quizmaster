import { fireEvent, render, screen } from "@testing-library/react";
import type { QuestionDraft } from "@quiz/shared";
import { describe, expect, it, vi } from "vitest";
import { UIQuestionCard } from "./UIQuestionCard";

const question: QuestionDraft = {
  id: "q-1",
  type: "true_false",
  text: "Water is wet.",
  correctAnswer: "True",
};

describe("UIQuestionCard", () => {
  it("shows the question's type and its fields", () => {
    render(
      <UIQuestionCard
        question={question}
        disabled={false}
        onChange={vi.fn()}
        onDeleteRequest={vi.fn()}
      />,
    );
    expect(document.querySelector(".ant-tag")).toHaveTextContent("True or false");
    expect(screen.getByLabelText("Question text")).toHaveValue("Water is wet.");
  });

  it("asks to delete when the round X is used", () => {
    const onDeleteRequest = vi.fn();
    render(
      <UIQuestionCard
        question={question}
        disabled={false}
        onChange={vi.fn()}
        onDeleteRequest={onDeleteRequest}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete question" }));
    expect(onDeleteRequest).toHaveBeenCalledTimes(1);
  });

  it("disables the X when the set is locked", () => {
    render(
      <UIQuestionCard question={question} disabled onChange={vi.fn()} onDeleteRequest={vi.fn()} />,
    );
    expect(screen.getByRole("button", { name: "Delete question" })).toBeDisabled();
  });
});
