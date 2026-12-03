import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UIEditorsTable, type EditorRow } from "./UIEditorsTable";

const editors: EditorRow[] = [
  { id: "e-1", email: "ana@example.com", role: "editor", isActive: true },
];

describe("UIEditorsTable", () => {
  it("lists each editor with its role and active state", () => {
    render(<UIEditorsTable editors={editors} onRoleChange={vi.fn()} onActiveChange={vi.fn()} />);
    expect(screen.getByText("ana@example.com")).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Active for ana@example.com" })).toBeChecked();
  });

  it("reports an active change for the editor", () => {
    const onActiveChange = vi.fn();
    render(
      <UIEditorsTable editors={editors} onRoleChange={vi.fn()} onActiveChange={onActiveChange} />,
    );
    fireEvent.click(screen.getByRole("switch", { name: "Active for ana@example.com" }));
    expect(onActiveChange).toHaveBeenCalledWith("e-1", false);
  });

  it("shows an empty state when there are no editors", () => {
    render(<UIEditorsTable editors={[]} onRoleChange={vi.fn()} onActiveChange={vi.fn()} />);
    expect(screen.getByText("No editors yet.")).toBeInTheDocument();
  });
});
