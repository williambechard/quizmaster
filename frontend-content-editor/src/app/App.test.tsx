import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import copy from "@quiz/data/copy.config.json";
import { App } from "./App";

describe("App", () => {
  it("renders the app title from the shared copy file", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: copy.app.title })).toBeInTheDocument();
  });
});
