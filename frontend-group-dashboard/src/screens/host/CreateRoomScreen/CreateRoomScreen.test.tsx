import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import copy from "@quiz/data/copy.config.json";
import { describe, expect, it, vi } from "vitest";
import { CreateRoomScreen } from "./CreateRoomScreen";

const createRoomMock = vi.fn();
vi.mock("../../../services/roomApi", () => ({
  createRoom: (...args: unknown[]) => createRoomMock(...args),
}));

describe("CreateRoomScreen", () => {
  it("creates a room with the chosen settings and passes the result on", async () => {
    const room = { roomCode: "K7XQ9M", hostToken: "t".repeat(43), joinPath: "/join/K7XQ9M" };
    createRoomMock.mockResolvedValue({ ok: true, room });
    const onCreated = vi.fn();
    render(<CreateRoomScreen onCreated={onCreated} />);

    fireEvent.click(screen.getByRole("button", { name: copy.host.createSubmit }));

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(room));
    expect(createRoomMock).toHaveBeenCalledWith(10, 20);
  });

  it("shows a message when the room could not be created", async () => {
    createRoomMock.mockResolvedValue({ ok: false, error: "rate_limited" });
    render(<CreateRoomScreen onCreated={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: copy.host.createSubmit }));

    expect(await screen.findByRole("alert")).toHaveTextContent(copy.host.createError);
  });
});
