import { fireEvent, render, screen } from "@testing-library/react";
import type { QuestionDraft } from "@quiz/shared";
import { describe, expect, it, vi } from "vitest";
import type { DragHandleProps } from "./UIQuestionCard";
import { UIQuestionCard } from "./UIQuestionCard";

const question: QuestionDraft = {
  id: "q-1",
  type: "true_false",
  text: "Water is wet.",
  correctAnswer: "True",
};

const dragHandle: DragHandleProps = {
  setActivatorNodeRef: () => undefined,
  attributes: {
    role: "button",
    tabIndex: 0,
    "aria-disabled": false,
    "aria-pressed": undefined,
    "aria-roledescription": "sortable",
    "aria-describedby": "dnd-description",
  },
  listeners: undefined,
};

function renderCard(overrides: Partial<Parameters<typeof UIQuestionCard>[0]> = {}) {
  const props = {
    number: 2,
    question,
    disabled: false,
    onChange: vi.fn(),
    onRemove: vi.fn(),
    ...overrides,
  };
  render(<UIQuestionCard {...props} />);
  return props;
}

describe("UIQuestionCard", () => {
  it("shows the question number and its type", () => {
    renderCard();
    expect(screen.getByText("Question 2")).toBeInTheDocument();
    expect(document.querySelector(".ant-tag")).toHaveTextContent("True or false");
  });

  it("calls onRemove when the remove action is used", () => {
    const props = renderCard();
    fireEvent.click(screen.getByRole("button", { name: "Remove question 2" }));
    expect(props.onRemove).toHaveBeenCalledTimes(1);
  });

  it("renders a labelled drag handle when the list makes the card sortable", () => {
    renderCard({ dragHandle });
    expect(screen.getByRole("button", { name: "Drag question 2 to reorder" })).toBeInTheDocument();
  });

  it("renders no drag handle without sorting props", () => {
    renderCard();
    expect(screen.queryByRole("button", { name: /Drag question/ })).toBeNull();
  });
});
