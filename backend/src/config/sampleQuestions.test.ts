import { questionSetSchema } from "@quiz/shared";
import sample from "@quiz/data/sample-question-set.json";
import { describe, expect, it } from "vitest";

describe("sample question set", () => {
  it("passes the question set schema", () => {
    const result = questionSetSchema.safeParse(sample);
    expect(result.success).toBe(true);
  });

  it("covers all three question types", () => {
    const types = new Set(sample.questions.map((question) => question.type));
    expect(types).toEqual(new Set(["true_false", "multiple_choice", "numeric"]));
  });
});
