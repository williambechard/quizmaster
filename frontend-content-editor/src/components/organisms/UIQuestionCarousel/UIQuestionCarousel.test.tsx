import { fireEvent, render, screen } from "@testing-library/react";
import type { QuestionDraft } from "@quiz/shared";
import { describe, expect, it, vi } from "vitest";
import { UIQuestionCarousel } from "./UIQuestionCarousel";

const questions: QuestionDraft[] = [
  { id: "q-1", type: "true_false", text: "First question", correctAnswer: "True" },
  { id: "q-2", type: "true_false", text: "Second question", correctAnswer: "False" },
  { id: "q-3", type: "numeric", text: "Third question", correctAnswer: 4, tolerance: 0 },
];

function renderCarousel(overrides: Partial<Parameters<typeof UIQuestionCarousel>[0]> = {}) {
  const props = {
    questions,
    disabled: false,
    emptyMessage: "No questions yet.",
    onChange: vi.fn(),
    onAdd: vi.fn(() => "q-new"),
    onRemove: vi.fn(),
    ...overrides,
  };
  render(<UIQuestionCarousel {...props} />);
  return props;
}

const shownText = () => (screen.getByLabelText("Question text") as HTMLInputElement).value;

describe("UIQuestionCarousel", () => {
  it("starts on the first question and shows its position", () => {
    renderCarousel();
    expect(shownText()).toBe("First question");
    expect(screen.getByText("1 of 3")).toBeInTheDocument();
  });

  it("moves with the next and previous buttons", () => {
    renderCarousel();
    fireEvent.click(screen.getByRole("button", { name: "Next question" }));
    expect(shownText()).toBe("Second question");
    fireEvent.click(screen.getByRole("button", { name: "Previous question" }));
    expect(shownText()).toBe("First question");
  });

  it("moves with the arrow keys when the carousel itself has focus", () => {
    renderCarousel();
    const carousel = screen.getByRole("region", { name: "Questions" });
    fireEvent.keyDown(carousel, { key: "ArrowRight" });
    expect(shownText()).toBe("Second question");
    fireEvent.keyDown(carousel, { key: "ArrowLeft" });
    expect(shownText()).toBe("First question");
  });

  it("ignores arrow keys typed inside a field", () => {
    renderCarousel();
    fireEvent.keyDown(screen.getByLabelText("Question text"), { key: "ArrowRight" });
    expect(shownText()).toBe("First question");
  });

  it("adds a question and shows it", () => {
    const props = renderCarousel({
      questions: [...questions],
      onAdd: vi.fn(() => "q-3"),
    });
    fireEvent.click(screen.getByRole("button", { name: "+ Add question" }));
    expect(props.onAdd).toHaveBeenCalledTimes(1);
  });

  it("moves to the next question after a delete, or the previous one at the end", () => {
    const onRemove = vi.fn();
    const view = (list: QuestionDraft[]) => (
      <UIQuestionCarousel
        questions={list}
        disabled={false}
        emptyMessage=""
        onChange={vi.fn()}
        onAdd={vi.fn()}
        onRemove={onRemove}
      />
    );
    const { rerender } = render(view(questions));

    fireEvent.click(screen.getByRole("button", { name: "Delete question" }));
    expect(onRemove).toHaveBeenLastCalledWith("q-1");
    rerender(view(questions.slice(1)));
    expect(shownText()).toBe("Second question");

    fireEvent.click(screen.getByRole("button", { name: "Next question" }));
    expect(shownText()).toBe("Third question");
    fireEvent.click(screen.getByRole("button", { name: "Delete question" }));
    expect(onRemove).toHaveBeenLastCalledWith("q-3");
    rerender(view(questions.slice(1, 2)));
    expect(shownText()).toBe("Second question");
  });

  it("shows the empty message when there are no questions", () => {
    renderCarousel({ questions: [], emptyMessage: "No questions match 'xyz'." });
    expect(screen.getByText("No questions match 'xyz'.")).toBeInTheDocument();
  });

  it("hides the add and delete actions when the set is locked", () => {
    renderCarousel({ disabled: true });
    expect(screen.queryByRole("button", { name: "+ Add question" })).toBeNull();
    expect(screen.getByRole("button", { name: "Delete question" })).toBeDisabled();
  });
});
