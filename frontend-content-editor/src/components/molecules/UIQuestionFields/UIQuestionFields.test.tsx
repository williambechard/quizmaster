import { fireEvent, render, screen } from "@testing-library/react";
import type { QuestionDraft } from "@quiz/shared";
import { describe, expect, it, vi } from "vitest";
import { UIQuestionFields } from "./UIQuestionFields";

const trueFalse: QuestionDraft = {
  id: "q-1",
  type: "true_false",
  text: "Water is wet.",
  correctAnswer: "True",
};

const multiple: QuestionDraft = {
  id: "q-2",
  type: "multiple_choice",
  text: "Pick one",
  options: ["Red", "Blue", "Green"],
  correctAnswer: "Blue",
};

function renderFields(question: QuestionDraft, overrides: { disabled?: boolean } = {}) {
  const onChange = vi.fn();
  render(
    <UIQuestionFields
      question={question}
      disabled={overrides.disabled ?? false}
      onChange={onChange}
    />,
  );
  return onChange;
}

describe("UIQuestionFields", () => {
  it("edits the question text", () => {
    const onChange = renderFields(trueFalse);
    fireEvent.change(screen.getByLabelText("Question text"), { target: { value: "Ice is hot." } });
    expect(onChange).toHaveBeenCalledWith({ ...trueFalse, text: "Ice is hot." });
  });

  it("keeps the ID and text when the type changes", () => {
    const onChange = renderFields(trueFalse);
    fireEvent.mouseDown(screen.getByLabelText("Type"));
    fireEvent.click(screen.getByText("Number"));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ id: "q-1", text: "Water is wet.", type: "numeric" }),
    );
  });

  it("shows one option per row, each with a radio button", () => {
    renderFields(multiple);
    expect(screen.getByLabelText("Option 1")).toHaveValue("Red");
    expect(
      screen.getByRole("radio", { name: "Option 2 is the correct answer" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });

  it("ticks the radio button of the correct option", () => {
    renderFields(multiple);
    expect(screen.getByRole("radio", { name: "Option 2 is the correct answer" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Option 1 is the correct answer" })).not.toBeChecked();
  });

  it("makes the option ticked by its radio button the correct answer", () => {
    const onChange = renderFields(multiple);
    fireEvent.click(screen.getByRole("radio", { name: "Option 3 is the correct answer" }));
    expect(onChange).toHaveBeenCalledWith({ ...multiple, correctAnswer: "Green" });
  });

  it("follows the correct option when its text changes", () => {
    const onChange = renderFields(multiple);
    fireEvent.change(screen.getByLabelText("Option 2"), { target: { value: "Navy" } });
    expect(onChange).toHaveBeenCalledWith({
      ...multiple,
      options: ["Red", "Navy", "Green"],
      correctAnswer: "Navy",
    });
  });

  it("does not offer seconds or points", () => {
    renderFields(multiple);
    expect(screen.queryByLabelText(/Seconds/)).toBeNull();
    expect(screen.queryByLabelText(/Points/)).toBeNull();
  });

  it("disables every field when the editor cannot change the set", () => {
    renderFields(trueFalse, { disabled: true });
    expect(screen.getByLabelText("Question text")).toBeDisabled();
  });
});
