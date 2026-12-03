import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UIAddQuestionButton } from "./UIAddQuestionButton";

describe("UIAddQuestionButton", () => {
  it("shows the add label", () => {
    render(<UIAddQuestionButton onClick={vi.fn()} />);
    expect(screen.getByRole("button", { name: "+ Add question" })).toBeInTheDocument();
  });

  it("calls onClick when pressed", () => {
    const onClick = vi.fn();
    render(<UIAddQuestionButton onClick={onClick} />);
    fireEvent.click(screen.getByRole("button", { name: "+ Add question" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
