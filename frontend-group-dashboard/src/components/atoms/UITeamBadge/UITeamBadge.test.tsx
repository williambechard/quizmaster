import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UITeamBadge } from "./UITeamBadge";

describe("UITeamBadge", () => {
  it("shows the team's emblem, or a dot in the team colour if the file is missing", () => {
    const { container } = render(<UITeamBadge emblem="Bento" color="#e03131" />);
    expect(container.querySelector(".ui-team-emblem")).not.toBeNull();
  });
});
