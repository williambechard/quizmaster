import { describe, expect, it } from "vitest";
import { isCorrect, isWellFormed, scoreAnswer, type Question } from "./scoreAnswer";
import { multiplierFor, nextStreak } from "./streak";

const trueFalse: Question = { id: "q1", type: "true_false", text: "T", correctAnswer: "True" };
const choice: Question = {
  id: "q2",
  type: "multiple_choice",
  text: "C",
  options: ["A", "B"],
  correctAnswer: "A",
};
const numeric: Question = { id: "q3", type: "numeric", text: "N", correctAnswer: 10, tolerance: 2 };

const base = { timeLimitMs: 20_000, basePoints: 100, speedBonusCap: 50, multiplier: 1 };

describe("isCorrect and isWellFormed", () => {
  it("matches true/false and multiple choice exactly", () => {
    expect(isCorrect(trueFalse, "True")).toBe(true);
    expect(isCorrect(trueFalse, "False")).toBe(false);
    expect(isCorrect(choice, "B")).toBe(false);
  });

  it("accepts numeric answers within the tolerance, inclusive", () => {
    expect(isCorrect(numeric, 8)).toBe(true);
    expect(isCorrect(numeric, 12)).toBe(true);
    expect(isCorrect(numeric, 12.5)).toBe(false);
  });

  it("rejects answers of the wrong shape", () => {
    expect(isWellFormed(choice, "C")).toBe(false);
    expect(isWellFormed(choice, 1)).toBe(false);
    expect(isWellFormed(numeric, "10")).toBe(false);
    expect(isWellFormed(trueFalse, "True")).toBe(true);
  });
});

describe("scoreAnswer", () => {
  it("awards the full speed bonus at time zero and none at the deadline", () => {
    expect(scoreAnswer({ ...base, question: choice, value: "A", elapsedMs: 0 })).toEqual({
      correct: true,
      speedBonus: 50,
      points: 150,
    });
    expect(scoreAnswer({ ...base, question: choice, value: "A", elapsedMs: 20_000 })).toEqual({
      correct: true,
      speedBonus: 0,
      points: 100,
    });
  });

  it("scores a wrong answer as zero", () => {
    expect(scoreAnswer({ ...base, question: choice, value: "B", elapsedMs: 0 })).toEqual({
      correct: false,
      speedBonus: 0,
      points: 0,
    });
  });

  it("applies the multiplier to base points only, not to the speed bonus", () => {
    const result = scoreAnswer({
      ...base,
      multiplier: 2,
      question: choice,
      value: "A",
      elapsedMs: 10_000,
    });
    expect(result.speedBonus).toBe(25);
    expect(result.points).toBe(200 + 25);
  });

  it("rounds the speed bonus down", () => {
    const result = scoreAnswer({ ...base, question: choice, value: "A", elapsedMs: 6_667 });
    expect(result.speedBonus).toBe(33);
  });
});

describe("streaks", () => {
  it("counts consecutive correct answers and resets on a miss", () => {
    expect(nextStreak(2, true)).toBe(3);
    expect(nextStreak(3, false)).toBe(0);
  });

  it("uses the highest step reached, capped at the maximum", () => {
    const steps = [
      { correctInRow: 3, multiplier: 1.5 },
      { correctInRow: 5, multiplier: 2 },
    ];
    expect(multiplierFor(2, steps, 3)).toBe(1);
    expect(multiplierFor(3, steps, 3)).toBe(1.5);
    expect(multiplierFor(5, steps, 3)).toBe(2);
    expect(multiplierFor(5, [{ correctInRow: 5, multiplier: 9 }], 3)).toBe(3);
  });
});
