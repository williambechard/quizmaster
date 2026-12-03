import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UINewSetForm } from "./UINewSetForm";

describe("UINewSetForm", () => {
  it("refuses a short name with capitals and does not call onCreate", () => {
    const onCreate = vi.fn().mockResolvedValue(null);
    render(<UINewSetForm onCreate={onCreate} />);
    fireEvent.change(screen.getByLabelText("Short name"), { target: { value: "Bad Name" } });
    fireEvent.click(screen.getByRole("button", { name: "Create set" }));
    expect(onCreate).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Short name")).toHaveAttribute("aria-invalid", "true");
  });

  it("creates the set with the short name and title", async () => {
    const onCreate = vi.fn().mockResolvedValue(null);
    render(<UINewSetForm onCreate={onCreate} />);
    fireEvent.change(screen.getByLabelText("Short name"), { target: { value: "office-quiz" } });
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: " Office quiz " } });
    fireEvent.click(screen.getByRole("button", { name: "Create set" }));
    await waitFor(() => expect(onCreate).toHaveBeenCalledWith("office-quiz", "Office quiz"));
  });

  it("shows the error returned when the set cannot be created", async () => {
    const onCreate = vi.fn().mockResolvedValue("Short name already used");
    render(<UINewSetForm onCreate={onCreate} />);
    fireEvent.change(screen.getByLabelText("Short name"), { target: { value: "taken" } });
    fireEvent.click(screen.getByRole("button", { name: "Create set" }));
    expect(await screen.findByText("Short name already used")).toBeInTheDocument();
  });
});
