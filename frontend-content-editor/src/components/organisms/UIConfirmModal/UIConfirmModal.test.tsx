import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UIConfirmModal } from "./UIConfirmModal";

const props = {
  title: "Delete this question?",
  message: "It is removed when you save.",
  confirmLabel: "Delete",
};

describe("UIConfirmModal", () => {
  it("shows the title and message while open", () => {
    render(<UIConfirmModal open {...props} onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByRole("dialog", { name: "Delete this question?" })).toBeInTheDocument();
    expect(screen.getByText("It is removed when you save.")).toBeInTheDocument();
  });

  it("calls onConfirm when the confirm button is used", () => {
    const onConfirm = vi.fn();
    render(<UIConfirmModal open {...props} onConfirm={onConfirm} onCancel={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("calls onCancel when cancel is used", () => {
    const onCancel = vi.fn();
    render(<UIConfirmModal open {...props} onConfirm={vi.fn()} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("is hidden when closed", () => {
    render(<UIConfirmModal open={false} {...props} onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
