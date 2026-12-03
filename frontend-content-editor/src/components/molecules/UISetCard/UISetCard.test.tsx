import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UISetCard } from "./UISetCard";

describe("UISetCard", () => {
  it("shows the title, short name, status, and question count", () => {
    render(
      <UISetCard
        title="Office trivia"
        slug="office-trivia"
        live={true}
        questionCount={12}
        actions={null}
      />,
    );
    expect(screen.getByRole("heading", { name: "Office trivia" })).toBeInTheDocument();
    expect(screen.getByText("office-trivia")).toBeInTheDocument();
    expect(screen.getByText("Live")).toBeInTheDocument();
    expect(screen.getByText(/12 questions/)).toBeInTheDocument();
  });

  it("uses the singular for one question", () => {
    render(<UISetCard title="Quick" slug="quick" live={false} questionCount={1} actions={null} />);
    expect(screen.getByText(/1 question$/)).toBeInTheDocument();
  });

  it("renders the actions slot", () => {
    render(
      <UISetCard
        title="Quick"
        slug="quick"
        live={false}
        questionCount={0}
        actions={<button type="button">Open</button>}
      />,
    );
    expect(screen.getByRole("button", { name: "Open" })).toBeInTheDocument();
  });
});
