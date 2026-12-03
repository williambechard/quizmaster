import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UICarouselSlot } from "./UICarouselSlot";

describe("UICarouselSlot", () => {
  it("marks the centre card as current and leaves it interactive", () => {
    const { container } = render(
      <UICarouselSlot offset={0} onSelect={vi.fn()}>
        <button type="button">Field</button>
      </UICarouselSlot>,
    );
    expect(container.firstElementChild).toHaveClass("ui-carousel-slot--current");
    expect(screen.getByRole("button", { name: "Field" })).toBeEnabled();
    expect(container.querySelector(".ui-carousel-slot__content")).not.toHaveAttribute("inert");
  });

  it("makes a neighbour inert and selects it when clicked", () => {
    const onSelect = vi.fn();
    const { container } = render(
      <UICarouselSlot offset={-1} onSelect={onSelect}>
        <button type="button">Field</button>
      </UICarouselSlot>,
    );
    expect(container.firstElementChild).toHaveClass("ui-carousel-slot--prev-1");
    expect(container.querySelector(".ui-carousel-slot__content")).toHaveAttribute("inert");
    fireEvent.click(container.firstElementChild as HTMLElement);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("does not select the centre card when clicked", () => {
    const onSelect = vi.fn();
    const { container } = render(
      <UICarouselSlot offset={0} onSelect={onSelect}>
        <span>Card</span>
      </UICarouselSlot>,
    );
    fireEvent.click(container.firstElementChild as HTMLElement);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("names the second neighbours on each side", () => {
    const { container, rerender } = render(
      <UICarouselSlot offset={2} onSelect={vi.fn()}>
        <span>Card</span>
      </UICarouselSlot>,
    );
    expect(container.firstElementChild).toHaveClass("ui-carousel-slot--next-2");
    rerender(
      <UICarouselSlot offset={-2} onSelect={vi.fn()}>
        <span>Card</span>
      </UICarouselSlot>,
    );
    expect(container.firstElementChild).toHaveClass("ui-carousel-slot--prev-2");
  });
});
