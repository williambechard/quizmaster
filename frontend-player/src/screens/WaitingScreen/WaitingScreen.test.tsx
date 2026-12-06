import { render, screen } from "@testing-library/react";
import type { RoomState } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { describe, expect, it } from "vitest";
import { WaitingScreen } from "./WaitingScreen";

const room: RoomState = {
  roomCode: "K7XQ9M",
  phase: "lobby",
  version: 3,
  maxPlayers: 200,
  teams: [
    { id: 1, name: "Red Rockets", color: "team-1", emblem: "emblem-1", memberCount: 2 },
    { id: 2, name: "Blue Bolts", color: "team-2", emblem: "emblem-2", memberCount: 1 },
  ],
  players: [
    {
      id: "p1",
      displayName: "Ada",
      teamId: 1,
      joinedAt: "2026-12-02T10:00:00.000Z",
      connected: true,
    },
  ],
};

describe("WaitingScreen", () => {
  it("shows the player's team and the lobby count", () => {
    render(<WaitingScreen room={room} teamId={2} />);
    expect(screen.getByText("Blue Bolts")).toBeInTheDocument();
    expect(screen.getByText("1 / 200")).toBeInTheDocument();
    expect(screen.getByText(copy.player.waitingBody)).toBeInTheDocument();
  });

  it("says the game has started once the host starts it", () => {
    render(<WaitingScreen room={{ ...room, phase: "started" }} teamId={1} />);
    expect(screen.getByText("The game has started.")).toBeInTheDocument();
  });
});
