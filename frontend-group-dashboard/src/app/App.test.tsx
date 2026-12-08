import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import copy from "@quiz/data/copy.config.json";
import { App } from "./App";

vi.mock("../services/roomApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../services/roomApi")>()),
  createRoom: vi.fn(),
  listQuestionSets: () => Promise.resolve([]),
}));

describe("App", () => {
  it("opens on the create-room screen", async () => {
    render(<App />);
    expect(await screen.findByRole("heading", { name: copy.host.createTitle })).toBeInTheDocument();
  });
});
