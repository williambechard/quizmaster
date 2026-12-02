import { render, screen } from "@testing-library/react";
import type { GameEnded } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { describe, expect, it } from "vitest";
import { EndScreen } from "./EndScreen";

const ended: GameEnded = {
  roomCode: "K7XQ9M",
  standings: [
    { teamId: 2, name: "Blue Bolts", colorToken: "team-2", total: 500, rank: 1 },
    { teamId: 1, name: "Red Rockets", colorToken: "team-1", total: 300, rank: 2 },
  ],
};

describe("EndScreen", () => {
  it("shows the team placing and the player's own total", () => {
    render(<EndScreen ended={ended} teamId={1} playerTotal={120} />);
    expect(screen.getByRole("heading", { name: copy.game.endTitle })).toBeInTheDocument();
    expect(screen.getByText(/Red Rockets: #2/)).toBeInTheDocument();
    expect(screen.getByText(/120/)).toBeInTheDocument();
  });
});
