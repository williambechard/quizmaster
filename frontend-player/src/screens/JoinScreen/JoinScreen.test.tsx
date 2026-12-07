import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import copy from "@quiz/data/copy.config.json";
import { JoinScreen } from "./JoinScreen";

describe("JoinScreen", () => {
  it("pre-fills the code from the join link and uppercases what is submitted", async () => {
    const onJoin = vi.fn().mockResolvedValue(null);
    render(<JoinScreen initialCode="k7xq9m" onJoin={onJoin} />);

    expect(screen.getByDisplayValue("K7XQ9M")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(new RegExp(copy.player.nameLabel)), {
      target: { value: "  Ada  " },
    });
    fireEvent.click(screen.getByRole("button", { name: copy.player.joinTitle }));

    await waitFor(() => expect(onJoin).toHaveBeenCalledWith("K7XQ9M", "Ada"));
  });

  it("shows the friendly message for a refused join", async () => {
    const onJoin = vi.fn().mockResolvedValue("join_refused");
    render(<JoinScreen initialCode="" onJoin={onJoin} />);

    fireEvent.click(screen.getByRole("button", { name: copy.player.joinTitle }));

    expect(await screen.findByRole("alert")).toHaveTextContent(copy.player.errors.join_refused);
  });
});
