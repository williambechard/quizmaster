import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { UISetList, type SetListItem } from "./UISetList";

const sets: SetListItem[] = [
  {
    id: "set-1",
    title: "Office trivia",
    slug: "office-trivia",
    questionCount: 5,
    isActive: true,
    ownerLabel: "You",
  },
];

describe("UISetList", () => {
  it("shows an empty state when there are no sets", () => {
    render(
      <MemoryRouter>
        <UISetList sets={[]} />
      </MemoryRouter>,
    );
    expect(screen.getByText(/No question sets yet/)).toBeInTheDocument();
  });

  it("shows each set with a link to its editor", () => {
    render(
      <MemoryRouter>
        <UISetList sets={sets} />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { name: "Office trivia" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open" })).toHaveAttribute("href", "/sets/set-1");
  });
});
