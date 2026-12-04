import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UITeamBadge } from "./UITeamBadge";

describe("UITeamBadge", () => {
  it("draws a square in the team colour", () => {
    const { container } = render(<UITeamBadge colorToken="team-2" />);
    const svg = container.querySelector("svg");
    expect(svg?.style.getPropertyValue("--team-color")).toBe("var(--color-team-2)");
    expect(container.querySelector("rect")).not.toBeNull();
  });
});
