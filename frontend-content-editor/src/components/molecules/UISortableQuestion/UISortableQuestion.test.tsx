import { render, screen } from "@testing-library/react";
import type { QuestionDraft } from "@quiz/shared";
import { describe, expect, it, vi } from "vitest";
import { UISortableQuestion } from "./UISortableQuestion";

const question: QuestionDraft = {
  id: "q-1",
  type: "true_false",
  text: "Water is wet.",
  correctAnswer: "True",
};

describe("UISortableQuestion", () => {
  it("renders the question as a list item with a drag handle", () => {
    render(
      <ol>
        <UISortableQuestion
          id="q-1"
          number={1}
          question={question}
          disabled={false}
          onChange={vi.fn()}
          onRemove={vi.fn()}
        />
      </ol>,
    );
    expect(screen.getByRole("listitem")).toContainElement(
      screen.getByRole("button", { name: "Drag question 1 to reorder" }),
    );
  });
});
