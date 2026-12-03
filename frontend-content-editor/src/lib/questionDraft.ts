// Pure helpers for the question editor: new questions, and validation with the game's own
// rules (questionSetSchema). Kept apart from the screens so they can be tested directly.
import { questionSetSchema, type QuestionDraft } from "@quiz/shared";

export type QuestionType = QuestionDraft["type"];

/** Names shown to editors for each question type. */
export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  true_false: "True or false",
  multiple_choice: "Multiple choice",
  numeric: "Number",
};

let counter = 0;

/** A new question with a unique, valid ID (lowercase letters, digits, and hyphens). */
export function newQuestion(type: QuestionType): QuestionDraft {
  counter += 1;
  const id = `q-${Date.now().toString(36)}-${counter}`;
  const text = "";
  if (type === "multiple_choice") {
    return { id, type, text, options: ["", ""], correctAnswer: "" };
  }
  if (type === "numeric") {
    return { id, type, text, correctAnswer: 0, tolerance: 0 };
  }
  return { id, type: "true_false", text, correctAnswer: "True" };
}

export interface DraftIssue {
  path: string;
  message: string;
}

/**
 * Checks the whole set with the same schema the game uses. Each issue names the question by its
 * position in the list, so the editor can show it next to the right question.
 */
export function validateDraft(title: string, questions: readonly QuestionDraft[]): DraftIssue[] {
  const result = questionSetSchema.safeParse({ title, questions });
  if (result.success) {
    return [];
  }
  return result.error.issues.map((issue) => {
    const [kind, index] = issue.path;
    const label =
      kind === "questions" && typeof index === "number" ? `Question ${index + 1}` : "Set";
    return { path: label, message: issue.message };
  });
}

/** Moves the question at `index` by `delta` places (-1 for up, +1 for down). */
export function moveQuestion(
  questions: readonly QuestionDraft[],
  index: number,
  delta: number,
): QuestionDraft[] {
  const target = index + delta;
  if (target < 0 || target >= questions.length) {
    return [...questions];
  }
  const copy = [...questions];
  const [moved] = copy.splice(index, 1);
  if (moved) {
    copy.splice(target, 0, moved);
  }
  return copy;
}
