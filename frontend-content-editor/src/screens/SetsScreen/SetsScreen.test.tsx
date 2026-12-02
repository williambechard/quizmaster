import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { SetsScreen } from "./SetsScreen";

vi.mock("../../services/editorApi", () => ({
  listSets: vi
    .fn()
    .mockResolvedValue([
      { id: "s1", slug: "quiz", title: "Quiz", isActive: true, questionCount: 13, createdBy: "me" },
    ]),
  createSet: vi.fn(),
}));

describe("SetsScreen", () => {
  it("lists the sets with their status", async () => {
    render(
      <MemoryRouter>
        <SetsScreen userId="me" role="editor" />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Live")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("link", { name: "Quiz" })).toBeInTheDocument());
  });
});
