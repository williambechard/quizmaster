import { fireEvent, render, screen } from "@testing-library/react";
import type { QuestionDraft } from "@quiz/shared";
import { describe, expect, it, vi } from "vitest";
import { UIQuestionFields } from "./UIQuestionFields";

const question: QuestionDraft = {
  id: "q-1",
  type: "true_false",
  text: "Water is wet.",
  correctAnswer: "True",
};

function renderFields(overrides: Partial<Parameters<typeof UIQuestionFields>[0]> = {}) {
  const props = {
    question,
    disabled: false,
    onChange: vi.fn(),
    ...overrides,
  };
  render(<UIQuestionFields {...props} />);
  return props;
}

describe("UIQuestionFields", () => {
  it("edits the question text", () => {
    const props = renderFields();
    fireEvent.change(screen.getByLabelText("Question text"), { target: { value: "Ice is hot." } });
    expect(props.onChange).toHaveBeenCalledWith({ ...question, text: "Ice is hot." });
  });

  it("keeps the ID and text when the type changes", () => {
    const props = renderFields();
    fireEvent.mouseDown(screen.getByLabelText("Type"));
    fireEvent.click(screen.getByText("Number"));
    expect(props.onChange).toHaveBeenCalledWith(
      expect.objectContaining({ id: "q-1", text: "Water is wet.", type: "numeric" }),
    );
  });

  it("offers the multiple choice options for a multiple choice question", () => {
    renderFields({
      question: {
        id: "q-2",
        type: "multiple_choice",
        text: "Pick one",
        options: ["Red", "Blue"],
        correctAnswer: "",
      },
    });
    expect(screen.getByLabelText("Option 1")).toHaveValue("Red");
    expect(screen.getByLabelText("Option 2")).toHaveValue("Blue");
  });

  it("disables every field when the editor cannot change the set", () => {
    renderFields({ disabled: true });
    expect(screen.getByLabelText("Question text")).toBeDisabled();
  });
});
