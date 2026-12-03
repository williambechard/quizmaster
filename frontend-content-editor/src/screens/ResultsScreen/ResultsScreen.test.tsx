import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ResultsScreen } from "./ResultsScreen";

vi.mock("../../services/editorApi", () => ({
  listGames: vi.fn().mockResolvedValue([
    {
      id: "g1",
      roomCode: "K7XQ9M",
      questionSetSlug: "quiz",
      createdAt: "2026-12-02T10:00:00.000Z",
      endedAt: "2026-12-02T10:30:00.000Z",
    },
  ]),
  loadGameResults: vi.fn().mockResolvedValue({ teams: [], players: [] }),
}));

describe("ResultsScreen", () => {
  it("lists past games", async () => {
    render(<ResultsScreen />);
    await waitFor(() => expect(screen.getByText("K7XQ9M")).toBeInTheDocument());
    expect(screen.getByText("Finished")).toBeInTheDocument();
  });
});
