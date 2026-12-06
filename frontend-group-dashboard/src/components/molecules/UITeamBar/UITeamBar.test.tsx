import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UITeamBar } from "./UITeamBar";

describe("UITeamBar", () => {
  it("shows the team name and its score, and sizes the bar to the top score", () => {
    window.matchMedia = (() => ({ matches: true })) as unknown as typeof window.matchMedia;
    const { container } = render(
      <UITeamBar
        teamId={1}
        name="Red Rockets"
        color="#e03131"
        emblem="Bento"
        total={300}
        previousTotal={150}
        maxTotal={600}
      />,
    );
    expect(screen.getByText("Red Rockets")).toBeInTheDocument();
    expect(screen.getByText("300")).toBeInTheDocument();
    const fill = container.querySelector<HTMLElement>(".ui-team-bar__track");
    expect(fill?.style.getPropertyValue("--bar-height")).toBe("50%");
  });
});
