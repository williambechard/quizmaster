import { fireEvent, render, screen } from "@testing-library/react";
import type { BonusAnnouncement } from "@quiz/shared";
import { describe, expect, it, vi } from "vitest";
import { UIBonusBanner } from "./UIBonusBanner";

const bonus: BonusAnnouncement = {
  key: "fastest-fingers",
  title: "Fastest Fingers",
  teamId: 2,
  teamName: "Blue Bolts",
  points: 150,
  roundNumber: 5,
};

describe("UIBonusBanner", () => {
  it("shows the bonus to the team that won it", () => {
    const onDismiss = vi.fn();
    render(<UIBonusBanner bonus={bonus} teamId={2} onDismiss={onDismiss} />);
    expect(screen.getByText("Fastest Fingers")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "OK" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("shows nothing to other teams", () => {
    const { container } = render(<UIBonusBanner bonus={bonus} teamId={1} onDismiss={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});
