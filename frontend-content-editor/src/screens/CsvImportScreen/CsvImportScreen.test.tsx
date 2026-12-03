import { describe, expect, it, vi } from "vitest";
import { questionsFromCsv } from "@quiz/shared";
import { importBlockReason } from "../../lib/importRules";

vi.mock("../../services/editorApi", () => ({
  loadSet: vi.fn(),
  saveSet: vi.fn(),
  setPublished: vi.fn(),
  importQuestionSet: vi.fn(),
}));

const header =
  "set_title,position,type,text,option_1,option_2,option_3,option_4,correct_answer,numeric_tolerance,time_limit_seconds,base_points";

describe("importBlockReason", () => {
  it("blocks the import while any row has an error", () => {
    const result = questionsFromCsv([header, "Quiz,1,essay,Bad,,,,,,,,"].join("\n"));
    expect(importBlockReason(result, "quiz")).toContain("Fix the rows");
  });

  it("allows the import for a clean file with a valid short name", () => {
    const result = questionsFromCsv([header, "Quiz,1,true_false,Fine,,,,,True,,,"].join("\n"));
    expect(importBlockReason(result, "quiz")).toBeNull();
  });

  it("blocks an invalid short name", () => {
    const result = questionsFromCsv([header, "Quiz,1,true_false,Fine,,,,,True,,,"].join("\n"));
    expect(importBlockReason(result, "Bad Name")).toContain("short name");
  });
});
