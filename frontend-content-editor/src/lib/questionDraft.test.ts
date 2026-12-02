import { describe, expect, it } from "vitest";
import type { QuestionDraft } from "@quiz/shared";
import { moveQuestion, newQuestion, validateDraft } from "./questionDraft";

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

describe("moveQuestion", () => {
  it("swaps a question with its neighbour and leaves the ends alone", () => {
    const list = [newQuestion("true_false"), newQuestion("numeric"), newQuestion("true_false")];
    const [a, b, c] = list;
    expect(moveQuestion(list, 0, 1).map((question) => question.id)).toEqual([b?.id, a?.id, c?.id]);
    expect(moveQuestion(list, 0, -1)).toEqual(list);
  });
});
