import { describe, expect, it } from "vitest";
import type { QuestionDraft } from "@quiz/shared";
import { filterQuestions } from "./questionSearch";

const questions: QuestionDraft[] = [
  { id: "q1", type: "true_false", text: "Water is wet", correctAnswer: "True" },
  {
    id: "q2",
    type: "multiple_choice",
    text: "Which planet is largest?",
    options: ["Mars", "Jupiter"],
    correctAnswer: "Jupiter",
  },
  {
    id: "q3",
    type: "numeric",
    text: "How many legs does a spider have?",
    correctAnswer: 8,
    tolerance: 0,
  },
];

const ids = (matches: QuestionDraft[]) => matches.map((question) => question.id);

describe("filterQuestions", () => {
  it("matches the question text", () => {
    expect(ids(filterQuestions(questions, "planet"))).toEqual(["q2"]);
  });

  it("matches an option", () => {
    expect(ids(filterQuestions(questions, "mars"))).toEqual(["q2"]);
  });

  it("matches the correct answer", () => {
    expect(ids(filterQuestions(questions, "jupiter"))).toEqual(["q2"]);
    expect(ids(filterQuestions(questions, "8"))).toEqual(["q3"]);
  });

  it("matches the question type", () => {
    expect(ids(filterQuestions(questions, "number"))).toEqual(["q3"]);
    expect(ids(filterQuestions(questions, "true or false"))).toEqual(["q1"]);
  });

  it("requires every word to appear, in any field", () => {
    expect(ids(filterQuestions(questions, "spider legs"))).toEqual(["q3"]);
    expect(ids(filterQuestions(questions, "spider mars"))).toEqual([]);
  });

  it("ignores case and extra spaces", () => {
    expect(ids(filterQuestions(questions, "  WATER   wet "))).toEqual(["q1"]);
  });

  it("returns everything for an empty or blank query, in the original order", () => {
    expect(ids(filterQuestions(questions, ""))).toEqual(["q1", "q2", "q3"]);
    expect(ids(filterQuestions(questions, "   "))).toEqual(["q1", "q2", "q3"]);
  });

  it("returns nothing when no question matches", () => {
    expect(filterQuestions(questions, "xyzzy")).toEqual([]);
  });
});
