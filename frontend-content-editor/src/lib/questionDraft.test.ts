import { describe, expect, it } from "vitest";
import type { QuestionDraft } from "@quiz/shared";
import { newQuestion, validateDraft } from "./questionDraft";

describe("newQuestion", () => {
  it("creates questions with unique IDs that match the game's ID rule", () => {
    const first = newQuestion("true_false");
    const second = newQuestion("true_false");
    expect(first.id).not.toBe(second.id);
    expect(first.id).toMatch(/^[a-z0-9-]{1,40}$/);
  });
});

describe("validateDraft", () => {
  it("accepts a complete set", () => {
    const question = { ...newQuestion("true_false"), text: "Water is wet." };
    expect(validateDraft("Quiz", [question])).toEqual([]);
  });

  it("names the question with the problem", () => {
    const wrong: QuestionDraft = {
      id: "q-mc",
      type: "multiple_choice",
      text: "Pick",
      options: ["A", "B"],
      correctAnswer: "C",
    };
    const issues = validateDraft("Quiz", [wrong]);
    expect(issues[0]?.path).toBe("Question 1");
    expect(issues[0]?.message).toContain("correctAnswer");
  });

  it("requires at least one question", () => {
    expect(validateDraft("Quiz", []).length).toBeGreaterThan(0);
  });
});
