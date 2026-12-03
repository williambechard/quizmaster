import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UINewSetModal } from "./UINewSetModal";

describe("UINewSetModal", () => {
  it("shows the new-set form when open", () => {
    render(<UINewSetModal open onClose={vi.fn()} onCreate={vi.fn()} />);
    expect(screen.getByRole("dialog", { name: "New question set" })).toBeInTheDocument();
    expect(screen.getByLabelText("Short name")).toBeInTheDocument();
  });

  it("shows nothing when closed", () => {
    render(<UINewSetModal open={false} onClose={vi.fn()} onCreate={vi.fn()} />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes when the dialog's close control is used", () => {
    const onClose = vi.fn();
    render(<UINewSetModal open onClose={onClose} onCreate={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
