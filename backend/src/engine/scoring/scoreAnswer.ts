// Answer scoring (design/01_game_rules.md, "Scoring" and "Streak multiplier"). Pure functions.
import type { QuestionSet } from "@quiz/shared";

export type Question = QuestionSet["questions"][number];
export type AnswerValue = string | number;

/** Whether an answer matches the question. Numeric answers use the question's tolerance. */
export function isCorrect(question: Question, value: AnswerValue): boolean {
  if (question.type === "numeric") {
    return (
      typeof value === "number" && Math.abs(value - question.correctAnswer) <= question.tolerance
    );
  }
  return typeof value === "string" && value === question.correctAnswer;
}

/** True when the value has the right shape for the question type. */
export function isWellFormed(question: Question, value: AnswerValue): boolean {
  if (question.type === "numeric") {
    return typeof value === "number";
  }
  if (typeof value !== "string") {
    return false;
  }
  return question.type === "true_false"
    ? value === "True" || value === "False"
    : question.options.includes(value);
}

export interface ScoreInput {
  question: Question;
  value: AnswerValue;
  elapsedMs: number;
  timeLimitMs: number;
  basePoints: number;
  speedBonusCap: number;
  /** Streak multiplier after this answer is counted. Applies to base points only. */
  multiplier: number;
}

export interface ScoreResult {
  correct: boolean;
  speedBonus: number;
  points: number;
}

/**
 * A correct answer earns floor(base * multiplier) plus a speed bonus. The speed bonus falls
 * linearly from the cap at time zero to zero at the deadline. Wrong answers score zero.
 */
export function scoreAnswer(input: ScoreInput): ScoreResult {
  const correct = isCorrect(input.question, input.value);
  if (!correct) {
    return { correct: false, speedBonus: 0, points: 0 };
  }
  const fractionUsed = Math.min(Math.max(input.elapsedMs / input.timeLimitMs, 0), 1);
  const speedBonus = Math.floor(input.speedBonusCap * (1 - fractionUsed));
  const basePoints = Math.floor(input.basePoints * input.multiplier);
  return { correct: true, speedBonus, points: basePoints + speedBonus };
}
