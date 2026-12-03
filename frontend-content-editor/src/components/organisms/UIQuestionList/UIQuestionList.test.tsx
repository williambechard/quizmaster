import { fireEvent, render, screen } from "@testing-library/react";
import type { QuestionDraft } from "@quiz/shared";
import { describe, expect, it, vi } from "vitest";
import { UIQuestionList } from "./UIQuestionList";

const questions: QuestionDraft[] = [
  { id: "q-1", type: "true_false", text: "First", correctAnswer: "True" },
  { id: "q-2", type: "true_false", text: "Second", correctAnswer: "False" },
];

describe("UIQuestionList", () => {
  it("numbers the questions in order", () => {
    render(<UIQuestionList questions={questions} disabled={false} onChange={vi.fn()} />);
    expect(screen.getByText("Question 1")).toBeInTheDocument();
    expect(screen.getByText("Question 2")).toBeInTheDocument();
  });

  it("adds a question at the end", () => {
    const onChange = vi.fn();
    render(<UIQuestionList questions={questions} disabled={false} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Add question" }));
    const next = onChange.mock.calls[0]?.[0] as QuestionDraft[];
    expect(next).toHaveLength(3);
    expect(next[2]?.type).toBe("true_false");
  });

  it("removes the question whose remove action was used", () => {
    const onChange = vi.fn();
    render(<UIQuestionList questions={questions} disabled={false} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Remove question 1" }));
    expect(onChange).toHaveBeenCalledWith([questions[1]]);
  });

  it("hides the add action when the editor cannot change the set", () => {
    render(<UIQuestionList questions={questions} disabled={true} onChange={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Add question" })).toBeNull();
  });
});
