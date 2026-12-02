import { describe, expect, it, vi } from "vitest";
import { canEditSet } from "./SetEditorScreen";

describe("canEditSet", () => {
  it("lets an editor change only the sets they created", () => {
    expect(canEditSet({ createdBy: "me" }, "me", "editor")).toBe(true);
    expect(canEditSet({ createdBy: "someone-else" }, "me", "editor")).toBe(false);
  });

  it("lets an admin change any set", () => {
    expect(canEditSet({ createdBy: "someone-else" }, "me", "admin")).toBe(true);
  });
});

vi.mock("../../services/editorApi", () => ({
  loadSet: vi.fn(),
  saveSet: vi.fn(),
  setPublished: vi.fn(),
  importQuestionSet: vi.fn(),
}));
