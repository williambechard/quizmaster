import { fireEvent, render, screen } from "@testing-library/react";
import copy from "@quiz/data/copy.config.json";
import { describe, expect, it, vi } from "vitest";
import { UIHostControls } from "./UIHostControls";

describe("UIHostControls", () => {
  it("sends next, pause, and end from the buttons", () => {
    const onAction = vi.fn();
    render(<UIHostControls paused={false} ended={false} onAction={onAction} />);
    fireEvent.click(screen.getByRole("button", { name: copy.host.nextButton }));
    fireEvent.click(screen.getByRole("button", { name: copy.host.pauseButton }));
    fireEvent.click(screen.getByRole("button", { name: copy.host.endButton }));
    expect(onAction.mock.calls).toEqual([["next"], ["pause"], ["end"]]);
  });

  it("offers resume while paused", () => {
    const onAction = vi.fn();
    render(<UIHostControls paused ended={false} onAction={onAction} />);
    fireEvent.click(screen.getByRole("button", { name: copy.host.resumeButton }));
    expect(onAction).toHaveBeenCalledWith("resume");
  });

  it("disables the controls once the game has ended", () => {
    render(<UIHostControls paused={false} ended onAction={vi.fn()} />);
    expect(screen.getByRole("button", { name: copy.host.nextButton })).toBeDisabled();
  });
});
