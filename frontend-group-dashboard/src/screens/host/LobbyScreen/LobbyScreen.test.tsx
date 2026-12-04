import { fireEvent, render, screen } from "@testing-library/react";
import type { RoomState } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../../lib/projectorSignal", () => ({
  sendHello: vi.fn(),
  onReady: vi.fn(() => () => undefined),
}));
import { LobbyScreen } from "./LobbyScreen";

const startMock = vi.fn().mockResolvedValue(null);
const removeMock = vi.fn().mockResolvedValue(null);
let roomState: RoomState | null = null;

vi.mock("../../../hooks/useHostRoom", () => ({
  useHostRoom: () => ({
    room: roomState,
    round: null,
    reveal: null,
    bonus: null,
    ended: null,
    error: null,
    start: startMock,
    removeSeat: removeMock,
    control: vi.fn().mockResolvedValue(null),
  }),
}));

vi.mock("qrcode", () => ({
  default: { toDataURL: vi.fn().mockResolvedValue("data:image/png;base64,AAAA") },
}));

const lobby: RoomState = {
  roomCode: "K7XQ9M",
  phase: "lobby",
  version: 2,
  maxPlayers: 200,
  teams: [{ id: 1, name: "Red Rockets", colorToken: "team-1", memberCount: 1 }],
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

describe("LobbyScreen", () => {
  it("shows the room code and players, and enables start once someone has joined", () => {
    roomState = lobby;
    render(<LobbyScreen roomCode="K7XQ9M" hostToken={"t".repeat(43)} />);

    expect(screen.getByText("K7XQ9M")).toBeInTheDocument();
    expect(screen.getByText("Ada")).toBeInTheDocument();
    const start = screen.getByRole("button", { name: copy.host.startButton });
    expect(start).toBeEnabled();
    fireEvent.click(start);
    expect(startMock).toHaveBeenCalledTimes(1);
  });

  it("keeps start disabled while the lobby is empty", () => {
    roomState = { ...lobby, players: [] };
    render(<LobbyScreen roomCode="K7XQ9M" hostToken={"t".repeat(43)} />);
    expect(screen.getByRole("button", { name: copy.host.startButton })).toBeDisabled();
  });
});
