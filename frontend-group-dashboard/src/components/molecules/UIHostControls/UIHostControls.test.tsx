import { fireEvent, render, screen } from "@testing-library/react";
import copy from "@quiz/data/copy.config.json";
import { describe, expect, it, vi } from "vitest";
import { UIHostControls } from "./UIHostControls";

describe("UIHostControls", () => {
  it("sends next, and toggles between pause and resume", () => {
    const onAction = vi.fn();
    const { rerender } = render(
      <UIHostControls paused={false} ended={false} onAction={onAction} />,
    );
    fireEvent.click(screen.getByRole("button", { name: copy.host.nextButton }));
    expect(onAction).toHaveBeenLastCalledWith("next");

    fireEvent.click(screen.getByRole("button", { name: copy.host.pauseButton }));
    expect(onAction).toHaveBeenLastCalledWith("pause");

    rerender(<UIHostControls paused ended={false} onAction={onAction} />);
    fireEvent.click(screen.getByRole("button", { name: copy.host.resumeButton }));
    expect(onAction).toHaveBeenLastCalledWith("resume");
  });

  it("disables controls once the game has ended", () => {
    render(<UIHostControls paused={false} ended onAction={vi.fn()} />);
    expect(screen.getByRole("button", { name: copy.host.nextButton })).toBeDisabled();
  });
});
