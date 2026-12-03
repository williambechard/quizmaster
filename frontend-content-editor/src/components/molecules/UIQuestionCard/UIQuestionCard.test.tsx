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
      <UIQuestionCard question={question} disabled={false} onChange={vi.fn()} onRemove={vi.fn()} />,
    );
    expect(document.querySelector(".ant-tag")).toHaveTextContent("True or false");
    expect(screen.getByLabelText("Question text")).toHaveValue("Water is wet.");
  });

  it("calls onRemove when the delete action is used", () => {
    const onRemove = vi.fn();
    render(
      <UIQuestionCard
        question={question}
        disabled={false}
        onChange={vi.fn()}
        onRemove={onRemove}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete question" }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("disables the delete action when the set is locked", () => {
    render(<UIQuestionCard question={question} disabled onChange={vi.fn()} onRemove={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Delete question" })).toBeDisabled();
  });
});
