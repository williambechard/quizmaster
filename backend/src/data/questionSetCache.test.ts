import { describe, expect, it } from "vitest";
import type { QuestionSet } from "@quiz/shared";
import { createQuestionSetCache } from "./questionSetCache";

const fallback: Record<string, QuestionSet> = {
  "sample-question-set": {
    title: "Bundled sample",
    questions: [{ id: "q01", type: "true_false", text: "Sample", correctAnswer: "True" }],
  },
};

const fromDatabase: Record<string, QuestionSet> = {
  "live-set": {
    title: "Live",
    questions: [{ id: "q01", type: "true_false", text: "Live question", correctAnswer: "False" }],
  },
};

describe("question set cache", () => {
  it("uses the database sets when there are any", async () => {
    const cache = createQuestionSetCache({
      load: async () => fromDatabase,
      fallback,
      log: () => undefined,
    });
    await cache.refresh();
    expect(cache.origin()).toBe("database");
    expect(cache.list().map((set) => set.id)).toEqual(["live-set"]);
  });

  it("falls back to the bundled sample and says so when the database is empty", async () => {
    const logs: string[] = [];
    const cache = createQuestionSetCache({
      load: async () => ({}),
      fallback,
      log: (message) => logs.push(message),
    });
    await cache.refresh();
    expect(cache.origin()).toBe("fallback");
    expect(cache.get("sample-question-set")?.title).toBe("Bundled sample");
    expect(logs.some((line) => line.includes("bundled sample set"))).toBe(true);
  });

  it("keeps the last good sets when a refresh fails", async () => {
    let fail = false;
    const cache = createQuestionSetCache({
      load: async () => {
        if (fail) {
          throw new Error("network down");
        }
        return fromDatabase;
      },
      fallback,
      log: () => undefined,
    });
    await cache.refresh();
    fail = true;
    await cache.refresh();
    expect(cache.get("live-set")?.title).toBe("Live");
  });
  it("gives up on a database read that never returns and keeps the current sets", async () => {
    const logs: string[] = [];
    const cache = createQuestionSetCache({
      load: () => new Promise<Record<string, QuestionSet>>(() => undefined),
      fallback,
      log: (message) => logs.push(message),
      timeoutMs: 20,
    });
    await cache.refresh();
    expect(cache.origin()).toBe("fallback");
    expect(logs.some((line) => line.includes("timed out"))).toBe(true);
  });
});
