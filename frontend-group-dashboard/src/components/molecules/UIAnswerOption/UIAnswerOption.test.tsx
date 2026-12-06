import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UIAnswerOption } from "./UIAnswerOption";

const entrance = { className: "ui-entrance", style: {} };

describe("UIAnswerOption", () => {
  it("shows no green and no fill before the reveal", () => {
    const { container } = render(
      <ul>
        <UIAnswerOption
          label="Mars"
          revealed={false}
          flashing={false}
          correct
          share={0.5}
          entrance={entrance}
        />
      </ul>,
    );
    expect(container.querySelector(".ui-answer-option--correct")).toBeNull();
    expect(container.querySelector<HTMLElement>(".ui-answer-option__fill")?.style.width).toBe("");
  });

  it("turns green when correct and fills by its share on reveal", () => {
    const { container } = render(
      <ul>
        <UIAnswerOption
          label="Mars"
          revealed
          correct
          flashing={false}
          share={0.25}
          entrance={entrance}
        />
      </ul>,
    );
    expect(container.querySelector(".ui-answer-option--correct")).not.toBeNull();
    expect(screen.getByText("Mars")).toBeInTheDocument();
    const fill = container.querySelector<HTMLElement>(".ui-answer-option__fill");
    expect(fill?.style.getPropertyValue("--fill-scale")).toBe("0.25");
  });
});
