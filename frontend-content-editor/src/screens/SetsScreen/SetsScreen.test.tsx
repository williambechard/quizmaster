import { render, screen } from "@testing-library/react";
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
  it("lists the sets with their status, each card linking to its editor", async () => {
    render(
      <MemoryRouter>
        <SetsScreen userId="me" role="editor" />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Live")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Quiz" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Quiz/ })).toHaveAttribute("href", "/sets/s1");
    expect(screen.getByText(/Owner: You/)).toBeInTheDocument();
  });
});
