import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UICircleButton } from "./UICircleButton";

describe("UICircleButton", () => {
  it("is named by its label, since it shows only an icon", () => {
    render(
      <UICircleButton label="Delete question">
        <span>X</span>
      </UICircleButton>,
    );
    expect(screen.getByRole("button", { name: "Delete question" })).toHaveClass(
      "ui-circle-button--neutral",
    );
  });

  it("applies the danger tone", () => {
    render(
      <UICircleButton label="Delete question" tone="danger">
        <span>X</span>
      </UICircleButton>,
    );
    expect(screen.getByRole("button", { name: "Delete question" })).toHaveClass(
      "ui-circle-button--danger",
    );
  });

  it("calls onClick when pressed", () => {
    const onClick = vi.fn();
    render(
      <UICircleButton label="Close" onClick={onClick}>
        <span>X</span>
      </UICircleButton>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
