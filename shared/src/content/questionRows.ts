// Conversion between the game's question format and database rows for the `questions` table
// (design/05_data_model.md). Pure functions.
import type { QuestionDraft } from "./questionCsv";

/** One row as sent to replace_questions() and as read back from the `questions` table. */
export interface QuestionRow {
  external_id: string;
  position: number;
  type: "true_false" | "multiple_choice" | "numeric";
  text: string;
  options: string[] | null;
  correct_answer: string;
  numeric_tolerance: number;
  time_limit_seconds: number | null;
  base_points: number | null;
}

/** Questions in list order become positions 1, 2, 3, and so on. */
export function toQuestionRows(questions: readonly QuestionDraft[]): QuestionRow[] {
  return questions.map((question, index) => {
    const base = {
      external_id: question.id,
      position: index + 1,
      text: question.text,
      time_limit_seconds: question.timeLimitSeconds ?? null,
      base_points: question.basePoints ?? null,
    };
    if (question.type === "numeric") {
      return {
        ...base,
        type: "numeric",
        options: null,
        correct_answer: String(question.correctAnswer),
        numeric_tolerance: question.tolerance,
      };
    }
    if (question.type === "multiple_choice") {
      return {
        ...base,
        type: "multiple_choice",
        options: [...question.options],
        correct_answer: question.correctAnswer,
        numeric_tolerance: 0,
      };
    }
    return {
      ...base,
      type: "true_false",
      options: null,
      correct_answer: question.correctAnswer,
      numeric_tolerance: 0,
    };
  });
}

/** Rebuilds the game format from rows, in position order. */
export function fromQuestionRows(rows: readonly QuestionRow[]): QuestionDraft[] {
  return [...rows]
    .sort((a, b) => a.position - b.position)
    .map((row): QuestionDraft => {
      const base = {
        id: row.external_id,
        text: row.text,
        ...(row.time_limit_seconds !== null ? { timeLimitSeconds: row.time_limit_seconds } : {}),
        ...(row.base_points !== null ? { basePoints: row.base_points } : {}),
      };
      if (row.type === "numeric") {
        return {
          ...base,
          type: "numeric",
          correctAnswer: Number(row.correct_answer),
          tolerance: row.numeric_tolerance,
        };
      }
      if (row.type === "multiple_choice") {
        return {
          ...base,
          type: "multiple_choice",
          options: row.options ?? [],
          correctAnswer: row.correct_answer,
        };
      }
      return { ...base, type: "true_false", correctAnswer: row.correct_answer as "True" | "False" };
    });
}
