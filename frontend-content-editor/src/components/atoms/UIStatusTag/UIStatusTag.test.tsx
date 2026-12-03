import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UIStatusTag } from "./UIStatusTag";

describe("UIStatusTag", () => {
  it("shows Live for a published set", () => {
    render(<UIStatusTag live={true} />);
    expect(screen.getByText("Live")).toHaveClass("ui-status-tag--live");
  });

  it("shows Not published for a draft set", () => {
    render(<UIStatusTag live={false} />);
    expect(screen.getByText("Not published")).toHaveClass("ui-status-tag--draft");
  });
});
