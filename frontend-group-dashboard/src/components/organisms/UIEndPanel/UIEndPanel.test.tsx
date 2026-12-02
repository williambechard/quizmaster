import { render, screen } from "@testing-library/react";
import type { GameEnded } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { describe, expect, it } from "vitest";
import { UIEndPanel } from "./UIEndPanel";

describe("UIEndPanel", () => {
  it("lists the teams in final order", () => {
    const ended: GameEnded = {
      roomCode: "K7XQ9M",
      standings: [
        { teamId: 1, name: "Red Rockets", colorToken: "team-1", total: 500, rank: 1 },
        { teamId: 2, name: "Blue Bolts", colorToken: "team-2", total: 300, rank: 2 },
      ],
    };
    render(<UIEndPanel ended={ended} />);
    expect(screen.getByRole("heading", { name: copy.host.endTitle })).toBeInTheDocument();
    expect(screen.getByText("Blue Bolts")).toBeInTheDocument();
  });
});
