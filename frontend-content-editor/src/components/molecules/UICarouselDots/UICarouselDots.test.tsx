import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UICarouselDots } from "./UICarouselDots";

describe("UICarouselDots", () => {
  it("draws one dot per question and marks the current one", () => {
    render(<UICarouselDots total={5} current={2} onSelect={vi.fn()} />);
    expect(screen.getAllByRole("button")).toHaveLength(5);
    expect(screen.getByRole("button", { name: "Go to question 3" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("makes the dots smaller with distance from the current one", () => {
    const { container } = render(<UICarouselDots total={6} current={0} onSelect={vi.fn()} />);
    const items = container.querySelectorAll(".ui-carousel-dots__item");
    expect(items[0]).toHaveClass("ui-carousel-dots__item--distance-0");
    expect(items[1]).toHaveClass("ui-carousel-dots__item--distance-1");
    expect(items[2]).toHaveClass("ui-carousel-dots__item--distance-2");
    expect(items[3]).toHaveClass("ui-carousel-dots__item--distance-3");
    expect(items[5]).toHaveClass("ui-carousel-dots__item--distance-3");
  });

  it("selects the dot that was clicked", () => {
    const onSelect = vi.fn();
    render(<UICarouselDots total={4} current={0} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("button", { name: "Go to question 4" }));
    expect(onSelect).toHaveBeenCalledWith(3);
  });
});
