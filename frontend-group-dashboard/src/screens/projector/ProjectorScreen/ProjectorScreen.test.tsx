import { render, screen } from "@testing-library/react";
import copy from "@quiz/data/copy.config.json";
import { describe, expect, it, vi } from "vitest";
import { ProjectorScreen } from "./ProjectorScreen";

vi.mock("../../../lib/projectorSignal", () => ({
  sendReady: vi.fn(),
  onHello: vi.fn(() => () => undefined),
}));

vi.mock("qrcode", () => ({
  default: { toDataURL: vi.fn().mockResolvedValue("data:image/png;base64,AAAA") },
}));

let roomState: { phase: string; players: { id: string }[] } | null = null;

vi.mock("../../../hooks/useHostRoom", () => ({
  useHostRoom: () => ({
    room: roomState,
    round: null,
    reveal: null,
    bonus: null,
    ended: null,
    error: null,
  }),
}));

describe("ProjectorScreen", () => {
  it("waits in the lobby before the game starts", () => {
    roomState = { phase: "lobby", players: [] };
    render(<ProjectorScreen roomCode="K7XQ9M" hostToken={"t".repeat(43)} />);
    expect(screen.getByText(copy.projector.waitingForStart)).toBeInTheDocument();
  });

  it("shows the room code and the QR code while the lobby waits", async () => {
    roomState = { phase: "lobby", players: [] };
    render(<ProjectorScreen roomCode="K7XQ9M" hostToken={"t".repeat(43)} />);
    expect(screen.getByText("K7XQ9M")).toBeInTheDocument();
    expect(await screen.findByRole("img", { name: "Join QR code" })).toBeInTheDocument();
  });

  it("shows how many players have joined the lobby", () => {
    roomState = { phase: "lobby", players: [{ id: "a" }, { id: "b" }, { id: "c" }] };
    render(<ProjectorScreen roomCode="K7XQ9M" hostToken={"t".repeat(43)} />);
    expect(screen.getByText("Number of players in Room: 3")).toBeInTheDocument();
  });

  it("announces ready once the room state is loaded", async () => {
    const { sendReady } = await import("../../../lib/projectorSignal");
    roomState = { phase: "lobby", players: [] };
    render(<ProjectorScreen roomCode="K7XQ9M" hostToken={"t".repeat(43)} />);
    expect(sendReady).toHaveBeenCalledWith("K7XQ9M");
  });
});
