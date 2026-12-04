import { render, screen } from "@testing-library/react";
import copy from "@quiz/data/copy.config.json";
import { describe, expect, it, vi } from "vitest";
import { ProjectorScreen } from "./ProjectorScreen";

vi.mock("../../../lib/projectorSignal", () => ({
  sendReady: vi.fn(),
  onHello: vi.fn(() => () => undefined),
}));

let roomState: { phase: string } | null = null;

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
    roomState = { phase: "lobby" };
    render(<ProjectorScreen roomCode="K7XQ9M" hostToken={"t".repeat(43)} />);
    expect(screen.getByText(copy.projector.waitingForStart)).toBeInTheDocument();
  });

  it("announces ready once the room state is loaded", async () => {
    const { sendReady } = await import("../../../lib/projectorSignal");
    roomState = { phase: "lobby" };
    render(<ProjectorScreen roomCode="K7XQ9M" hostToken={"t".repeat(43)} />);
    expect(sendReady).toHaveBeenCalledWith("K7XQ9M");
  });
});
