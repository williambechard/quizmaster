import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UIRoomCodeCard } from "./UIRoomCodeCard";

vi.mock("qrcode", () => ({
  default: { toDataURL: vi.fn().mockResolvedValue("data:image/png;base64,AAAA") },
}));

describe("UIRoomCodeCard", () => {
  it("shows the room code and the QR image", async () => {
    render(<UIRoomCodeCard roomCode="K7XQ9M" joinUrl="https://quiz.example.com/join/K7XQ9M" />);
    expect(screen.getByText("K7XQ9M")).toBeInTheDocument();
    expect(await screen.findByRole("img", { name: "Join QR code" })).toHaveAttribute(
      "src",
      "data:image/png;base64,AAAA",
    );
    await waitFor(() => expect(screen.getByRole("img")).toBeInTheDocument());
  });
});
