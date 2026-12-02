import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { AppRoutes } from "./routes";

vi.mock("../hooks/useEditorSession", () => ({
  useEditorSession: () => ({ status: "signed-out" }),
}));

vi.mock("../services/editorApi", () => ({
  signInWithGoogle: vi.fn().mockResolvedValue(null),
  claimEditorRole: vi.fn(),
  signOut: vi.fn(),
}));

describe("editor app", () => {
  it("shows the Google sign-in screen to signed-out visitors", () => {
    render(
      <MemoryRouter>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(screen.getByRole("button", { name: "Sign in with Google" })).toBeInTheDocument();
  });
});
