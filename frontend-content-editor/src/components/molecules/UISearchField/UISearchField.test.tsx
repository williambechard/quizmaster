import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UISearchField } from "./UISearchField";

describe("UISearchField", () => {
  it("reports each change to the search text", () => {
    const onChange = vi.fn();
    render(<UISearchField value="" matchCount={null} total={3} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText("Search questions"), { target: { value: "mars" } });
    expect(onChange).toHaveBeenCalledWith("mars");
  });

  it("shows how many questions match while a search is active", () => {
    render(<UISearchField value="mars" matchCount={2} total={12} onChange={vi.fn()} />);
    expect(screen.getByRole("status")).toHaveTextContent("Showing 2 of 12");
  });

  it("shows no status when the search is empty", () => {
    render(<UISearchField value="" matchCount={null} total={12} onChange={vi.fn()} />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("clears on Escape", () => {
    const onChange = vi.fn();
    render(<UISearchField value="mars" matchCount={1} total={12} onChange={onChange} />);
    fireEvent.keyDown(screen.getByLabelText("Search questions"), { key: "Escape" });
    expect(onChange).toHaveBeenCalledWith("");
  });
});
