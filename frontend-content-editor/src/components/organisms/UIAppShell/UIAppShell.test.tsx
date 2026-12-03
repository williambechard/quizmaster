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

  it("has a hamburger button that names what it does", () => {
    renderShell(false);
    expect(screen.getByRole("button", { name: "Close navigation" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("toggles the drawer from the hamburger", () => {
    renderShell(false);
    fireEvent.click(screen.getByRole("button", { name: "Close navigation" }));
    expect(screen.getByRole("button", { name: "Open navigation" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("marks the current section in the drawer", () => {
    renderShell(false);
    expect(document.querySelector(".ant-menu-item-selected")).toHaveTextContent("Question sets");
  });

  it("shows the Editors item to admins only", () => {
    renderShell(false);
    expect(screen.queryByRole("menuitem", { name: "Editors" })).toBeNull();
    renderShell(true);
    expect(screen.getAllByRole("menuitem", { name: "Editors" })).not.toHaveLength(0);
  });

  it("navigates when a section is chosen", () => {
    const { onNavigate } = renderShell(false);
    fireEvent.click(screen.getAllByRole("menuitem", { name: "Results" })[0] as HTMLElement);
    expect(onNavigate).toHaveBeenCalledWith("/results");
  });

  it("signs out when the sign-out button is used", () => {
    const { onSignOut } = renderShell(false);
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });
});
