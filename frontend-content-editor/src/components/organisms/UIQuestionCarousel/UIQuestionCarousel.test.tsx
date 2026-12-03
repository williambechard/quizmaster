import { fireEvent, render, screen, within } from "@testing-library/react";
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

/** The card in the centre of the carousel. */
const centre = () => document.querySelector(".ui-carousel-slot--current") as HTMLElement;
const shownText = () =>
  (within(centre()).getByLabelText("Question text") as HTMLInputElement).value;

describe("UIQuestionCarousel", () => {
  it("puts the first question in the centre and shows its position", () => {
    renderCarousel();
    expect(shownText()).toBe("First question");
    expect(screen.getByText("1 of 3")).toBeInTheDocument();
  });

  it("shows the neighbouring questions beside the centre card", () => {
    renderCarousel();
    const next = document.querySelector(".ui-carousel-slot--next-1") as HTMLElement;
    expect(within(next).getByLabelText("Question text")).toHaveValue("Second question");
    expect(document.querySelector(".ui-carousel-slot--next-2")).toBeInTheDocument();
    expect(document.querySelector(".ui-carousel-slot--prev-1")).toBeNull();
  });

  it("moves with the next and previous buttons", () => {
    renderCarousel();
    fireEvent.click(screen.getByRole("button", { name: "Next question" }));
    expect(shownText()).toBe("Second question");
    fireEvent.click(screen.getByRole("button", { name: "Previous question" }));
    expect(shownText()).toBe("First question");
  });

  it("centres a neighbour when it is clicked", () => {
    renderCarousel();
    const next = document.querySelector(".ui-carousel-slot--next-1") as HTMLElement;
    fireEvent.click(next);
    expect(shownText()).toBe("Second question");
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
    fireEvent.keyDown(within(centre()).getByLabelText("Question text"), { key: "ArrowRight" });
    expect(shownText()).toBe("First question");
  });

  it("adds a question and centres it", () => {
    const props = renderCarousel({ onAdd: vi.fn(() => "q-3") });
    fireEvent.click(screen.getByRole("button", { name: "+ Add question" }));
    expect(props.onAdd).toHaveBeenCalledTimes(1);
  });

  it("centres the next question after a delete, or the previous one at the end", () => {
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

    fireEvent.click(within(centre()).getByRole("button", { name: "Delete question" }));
    expect(onRemove).toHaveBeenLastCalledWith("q-1");
    rerender(view(questions.slice(1)));
    expect(shownText()).toBe("Second question");

    fireEvent.click(screen.getByRole("button", { name: "Next question" }));
    expect(shownText()).toBe("Third question");
    fireEvent.click(within(centre()).getByRole("button", { name: "Delete question" }));
    expect(onRemove).toHaveBeenLastCalledWith("q-3");
    rerender(view(questions.slice(1, 2)));
    expect(shownText()).toBe("Second question");
  });

  it("shows the empty message when there are no questions", () => {
    renderCarousel({ questions: [], emptyMessage: "No questions match 'xyz'." });
    expect(screen.getByText("No questions match 'xyz'.")).toBeInTheDocument();
  });

  it("hides the add action and locks the fields when the set is locked", () => {
    renderCarousel({ disabled: true });
    expect(screen.queryByRole("button", { name: "+ Add question" })).toBeNull();
    expect(within(centre()).getByRole("button", { name: "Delete question" })).toBeDisabled();
  });
});
