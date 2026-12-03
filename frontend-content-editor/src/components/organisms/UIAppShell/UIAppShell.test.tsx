import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { UIAppShell } from "./UIAppShell";

function renderShell(isAdmin: boolean, onSignOut = vi.fn()) {
  render(
    <MemoryRouter>
      <UIAppShell
        brand="Quizmaster editor"
        email="editor@example.com"
        isAdmin={isAdmin}
        activeKey="/"
        onSignOut={onSignOut}
      >
        <p>Page body</p>
      </UIAppShell>
    </MemoryRouter>,
  );
  return onSignOut;
}

describe("UIAppShell", () => {
  it("shows the brand, the email, and the page content", () => {
    renderShell(false);
    expect(screen.getByText("Quizmaster editor")).toBeInTheDocument();
    expect(screen.getByText("editor@example.com")).toBeInTheDocument();
    expect(screen.getByText("Page body")).toBeInTheDocument();
  });

  it("shows the Editors link to admins only", () => {
    renderShell(false);
    expect(screen.queryByRole("link", { name: "Editors" })).toBeNull();
  });

  it("shows the Editors link to admins", () => {
    renderShell(true);
    expect(screen.getByRole("link", { name: "Editors" })).toHaveAttribute("href", "/editors");
  });

  it("signs out when the sign-out button is used", () => {
    const onSignOut = renderShell(false);
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });
});
