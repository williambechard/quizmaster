import { fireEvent, render, screen } from "@testing-library/react";
import copy from "@quiz/data/copy.config.json";
import { describe, expect, it, vi } from "vitest";
import { UIPlayerRow } from "./UIPlayerRow";

describe("UIPlayerRow", () => {
  it("shows the name, team, and join time, and calls onRemove", () => {
    const onRemove = vi.fn();
    render(
      <ul>
        <UIPlayerRow
          displayName="Ada"
          teamName="Red Rockets"
          joinedAt="2026-12-02T10:15:00.000Z"
          connected
          onRemove={onRemove}
        />
      </ul>,
    );
    expect(screen.getByText("Ada")).toBeInTheDocument();
    expect(screen.getByText("Red Rockets")).toBeInTheDocument();
    expect(screen.getByRole("time")).toHaveAttribute("dateTime", "2026-12-02T10:15:00.000Z");

    fireEvent.click(screen.getByRole("button", { name: copy.host.removeButton }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});
