import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UICarouselControls } from "./UICarouselControls";

describe("UICarouselControls", () => {
  it("shows the position and total", () => {
    render(<UICarouselControls position={3} total={12} onPrevious={vi.fn()} onNext={vi.fn()} />);
    expect(screen.getByText("3 of 12")).toBeInTheDocument();
  });

  it("calls the previous and next handlers", () => {
    const onPrevious = vi.fn();
    const onNext = vi.fn();
    render(<UICarouselControls position={2} total={5} onPrevious={onPrevious} onNext={onNext} />);
    fireEvent.click(screen.getByRole("button", { name: "Previous question" }));
    fireEvent.click(screen.getByRole("button", { name: "Next question" }));
    expect(onPrevious).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it("disables previous on the first question and next on the last", () => {
    const { rerender } = render(
      <UICarouselControls position={1} total={3} onPrevious={vi.fn()} onNext={vi.fn()} />,
    );
    expect(screen.getByRole("button", { name: "Previous question" })).toBeDisabled();
    rerender(<UICarouselControls position={3} total={3} onPrevious={vi.fn()} onNext={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Next question" })).toBeDisabled();
  });
});
