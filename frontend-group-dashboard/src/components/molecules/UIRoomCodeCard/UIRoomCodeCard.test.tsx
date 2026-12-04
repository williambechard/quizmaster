import { render, screen, waitFor } from "@testing-library/react";
import copy from "@quiz/data/copy.config.json";
import { describe, expect, it, vi } from "vitest";
import { UIRoomCodeCard } from "./UIRoomCodeCard";

vi.mock("qrcode", () => ({
  default: { toDataURL: vi.fn().mockResolvedValue("data:image/png;base64,AAAA") },
}));

describe("UIRoomCodeCard", () => {
  it("shows the room code and the scan hint", () => {
    render(<UIRoomCodeCard roomCode="K7XQ9M" joinUrl="https://quiz.example/join/K7XQ9M" />);
    expect(screen.getByText("K7XQ9M")).toBeInTheDocument();
    expect(screen.getByText(copy.host.scanHint)).toBeInTheDocument();
  });

  it("shows the QR code once it has been drawn", async () => {
    render(<UIRoomCodeCard roomCode="K7XQ9M" joinUrl="https://quiz.example/join/K7XQ9M" />);
    expect(await screen.findByRole("img", { name: "Join QR code" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("img")).toHaveAttribute("src"));
  });
});
