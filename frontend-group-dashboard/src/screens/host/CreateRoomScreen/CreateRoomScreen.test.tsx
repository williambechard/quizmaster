import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import copy from "@quiz/data/copy.config.json";
import { describe, expect, it, vi } from "vitest";
import { CreateRoomScreen } from "./CreateRoomScreen";

const createRoomMock = vi.fn();
vi.mock("../../../services/roomApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../services/roomApi")>()),
  createRoom: (...args: unknown[]) => createRoomMock(...args),
  listQuestionSets: () =>
    Promise.resolve([{ id: "sample-question-set", title: "Sample", questionCount: 13 }]),
}));

describe("CreateRoomScreen", () => {
  it("creates a room with the chosen set and settings and passes the result on", async () => {
    const room = { roomCode: "K7XQ9M", hostToken: "t".repeat(43), joinPath: "/join/K7XQ9M" };
    createRoomMock.mockResolvedValue({ ok: true, room });
    const onCreated = vi.fn();
    render(<CreateRoomScreen onCreated={onCreated} />);

    expect(await screen.findByText("Sample (13)")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: copy.host.createSubmit }));

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(room));
    expect(createRoomMock).toHaveBeenCalledWith(10, 20, "sample-question-set");
  });

  it("shows a message when the room could not be created", async () => {
    createRoomMock.mockResolvedValue({ ok: false, error: "rate_limited" });
    render(<CreateRoomScreen onCreated={vi.fn()} />);

    expect(await screen.findByText("Sample (13)")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: copy.host.createSubmit }));

    expect(await screen.findByRole("alert")).toHaveTextContent(copy.host.createError);
  });
});
