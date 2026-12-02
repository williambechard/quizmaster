import { render, screen } from "@testing-library/react";
import type { BonusAnnouncement } from "@quiz/shared";
import { describe, expect, it, vi } from "vitest";
import { UIBonusTakeover } from "./UIBonusTakeover";

const bonus: BonusAnnouncement = {
  key: "lucky-draw",
  title: "Lucky Draw",
  teamId: 3,
  teamName: "Green Giants",
  points: 200,
  roundNumber: 4,
};

describe("UIBonusTakeover", () => {
  it("names the winning team and the bonus", () => {
    render(<UIBonusTakeover bonus={bonus} onDone={vi.fn()} />);
    expect(screen.getByText("Lucky Draw")).toBeInTheDocument();
    expect(screen.getByText("Green Giants +200")).toBeInTheDocument();
  });
});
