import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import copy from "@quiz/data/copy.config.json";
import { App } from "./App";

describe("App", () => {
  it("opens on the create-room screen", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: copy.host.createTitle })).toBeInTheDocument();
  });
});
