import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UIFormField } from "./UIFormField";

describe("UIFormField", () => {
  it("links the label to the control", () => {
    render(
      <UIFormField id="title" label="Title">
        {(control) => <input {...control} />}
      </UIFormField>,
    );
    expect(screen.getByLabelText("Title")).toHaveAttribute("id", "title");
  });

  it("shows the error and points the control at it", () => {
    render(
      <UIFormField id="title" label="Title" error="Title is required.">
        {(control) => <input {...control} />}
      </UIFormField>,
    );
    const input = screen.getByLabelText("Title");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Title is required.");
  });

  it("shows no error markup when the field is valid", () => {
    render(
      <UIFormField id="title" label="Title">
        {(control) => <input {...control} />}
      </UIFormField>,
    );
    expect(screen.getByLabelText("Title")).not.toHaveAttribute("aria-invalid");
    expect(document.querySelector(".ui-form-field__error")).toBeNull();
  });
});
