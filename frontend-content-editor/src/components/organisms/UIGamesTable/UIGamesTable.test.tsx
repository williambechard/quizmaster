import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UIGamesTable, type GameRow } from "./UIGamesTable";

const games: GameRow[] = [
  {
    id: "g-1",
    roomCode: "K7XQ9M",
    questionSetSlug: "office-trivia",
    createdAt: "2026-11-30T10:00:00Z",
    finished: true,
  },
];

describe("UIGamesTable", () => {
  it("lists each game with its room, set, and status", () => {
    render(<UIGamesTable games={games} selectedId={null} onSelect={vi.fn()} />);
    expect(screen.getByText("K7XQ9M")).toBeInTheDocument();
    expect(screen.getByText("office-trivia")).toBeInTheDocument();
    expect(screen.getByText("Finished")).toBeInTheDocument();
  });

  it("reports which game's results were requested", () => {
    const onSelect = vi.fn();
    render(<UIGamesTable games={games} selectedId={null} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("button", { name: "View results" }));
    expect(onSelect).toHaveBeenCalledWith("g-1");
  });

  it("shows an empty state with no games", () => {
    render(<UIGamesTable games={[]} selectedId={null} onSelect={vi.fn()} />);
    expect(screen.getByText("No games have been played yet.")).toBeInTheDocument();
  });
});
