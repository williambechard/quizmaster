import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UIPointsFlight } from "./UIPointsFlight";

describe("UIPointsFlight", () => {
  it("shows the points and sets the path from the answer to the team bar", () => {
    const { container } = render(
      <UIPointsFlight
        flights={[
          {
            key: "team-1",
            points: 100,
            color: "#e03131",
            from: { x: 100, y: 200 },
            to: { x: 400, y: 600 },
          },
        ]}
      />,
    );
    expect(screen.getByText("+100")).toBeInTheDocument();
    const label = container.querySelector<HTMLElement>(".ui-points-flight");
    expect(label?.style.getPropertyValue("--flight-dx")).toBe("300px");
    expect(label?.style.getPropertyValue("--flight-dy")).toBe("400px");
  });
});
