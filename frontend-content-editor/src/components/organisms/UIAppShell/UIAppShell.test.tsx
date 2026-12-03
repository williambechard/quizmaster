import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UIAppShell } from "./UIAppShell";

function renderShell(isAdmin: boolean, { onNavigate = vi.fn(), onSignOut = vi.fn() } = {}) {
  render(
    <UIAppShell
      brand="Quizmaster editor"
      email="editor@example.com"
      isAdmin={isAdmin}
      activeKey="/"
      onNavigate={onNavigate}
      onSignOut={onSignOut}
    >
      <p>Page body</p>
    </UIAppShell>,
  );
  return { onNavigate, onSignOut };
}

describe("UIAppShell", () => {
  it("shows the brand, the email, and the page content", () => {
    renderShell(false);
    expect(screen.getByText("Quizmaster editor")).toBeInTheDocument();
    expect(screen.getByText("editor@example.com")).toBeInTheDocument();
    expect(screen.getByText("Page body")).toBeInTheDocument();
  });

  it("marks the current section's tab as selected", () => {
    renderShell(false);
    expect(screen.getByRole("tab", { name: "Question sets" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("shows the Editors tab to admins only", () => {
    renderShell(false);
    expect(screen.queryByRole("tab", { name: "Editors" })).toBeNull();
    renderShell(true);
    expect(screen.getAllByRole("tab", { name: "Editors" })).not.toHaveLength(0);
  });

  it("navigates when a tab is chosen", () => {
    const { onNavigate } = renderShell(false);
    fireEvent.click(screen.getByRole("tab", { name: "Results" }));
    expect(onNavigate).toHaveBeenCalledWith("/results");
  });

  it("signs out when the sign-out button is used", () => {
    const { onSignOut } = renderShell(false);
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });
});
