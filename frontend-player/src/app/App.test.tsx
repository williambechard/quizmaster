import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import copy from "@quiz/data/copy.config.json";
import { App } from "./App";

vi.mock("../services/roomSocket", () => ({
  loadStoredSession: () => null,
  clearStoredSession: () => undefined,
  storeSession: () => undefined,
  joinRoom: vi.fn(),
  resumeRoom: vi.fn(),
  onRoomState: () => () => undefined,
  onServerEvent: () => () => undefined,
  submitAnswer: vi.fn(),
}));

describe("App", () => {
  it("opens on the join screen", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: copy.player.joinTitle })).toBeInTheDocument();
  });
});
