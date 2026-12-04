import { fireEvent, render, screen } from "@testing-library/react";
import copy from "@quiz/data/copy.config.json";
import { describe, expect, it, vi } from "vitest";
import { UIPlayerRow } from "./UIPlayerRow";

describe("UIPlayerRow", () => {
  it("shows the name and team", () => {
    render(
      <ul>
        <UIPlayerRow
          displayName="Ada"
          teamName="Red Rockets"
          joinedAt="2026-12-02T10:00:00.000Z"
          connected
          onRemove={vi.fn()}
        />
      </ul>,
    );
    expect(screen.getByText("Ada")).toBeInTheDocument();
    expect(screen.getByText("Red Rockets")).toBeInTheDocument();
  });

  it("calls onRemove from the remove button", () => {
    const onRemove = vi.fn();
    render(
      <ul>
        <UIPlayerRow
          displayName="Ada"
          teamName=""
          joinedAt="2026-12-02T10:00:00.000Z"
          connected
          onRemove={onRemove}
        />
      </ul>,
    );
    fireEvent.click(screen.getByRole("button", { name: copy.host.removeButton }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("marks a player who has dropped off as offline", () => {
    render(
      <ul>
        <UIPlayerRow
          displayName="Grace"
          teamName=""
          joinedAt="2026-12-02T10:00:00.000Z"
          connected={false}
          onRemove={vi.fn()}
        />
      </ul>,
    );
    expect(screen.getByText("offline")).toBeInTheDocument();
  });
});
