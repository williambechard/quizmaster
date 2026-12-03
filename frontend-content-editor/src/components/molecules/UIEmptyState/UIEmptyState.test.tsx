import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UIEmptyState } from "./UIEmptyState";

describe("UIEmptyState", () => {
  it("shows the message and the action", () => {
    render(<UIEmptyState message="No sets yet" action={<button type="button">New set</button>} />);
    expect(screen.getByText("No sets yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New set" })).toBeInTheDocument();
  });
});
