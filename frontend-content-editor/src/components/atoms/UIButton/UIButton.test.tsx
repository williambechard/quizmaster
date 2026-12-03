import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UIButton } from "./UIButton";

describe("UIButton", () => {
  it("renders a native button that defaults to type button", () => {
    render(<UIButton>Save</UIButton>);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveClass("ui-button", "ui-button--default");
  });

  it("applies the variant class", () => {
    render(<UIButton variant="danger">Remove</UIButton>);
    expect(screen.getByRole("button", { name: "Remove" })).toHaveClass("ui-button--danger");
  });

  it("calls onClick and does nothing when disabled", () => {
    const onClick = vi.fn();
    const { rerender } = render(<UIButton onClick={onClick}>Go</UIButton>);
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <UIButton onClick={onClick} disabled>
        Go
      </UIButton>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
