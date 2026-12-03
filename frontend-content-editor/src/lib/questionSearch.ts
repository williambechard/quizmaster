// Search rules for the set editor (plan 007, decision 6). Pure, so the rules are tested directly.
import type { QuestionDraft } from "@quiz/shared";
import { QUESTION_TYPE_LABELS } from "./questionDraft";

/** Everything an editor can search for in one question, in lowercase. */
export function searchableText(question: QuestionDraft): string {
  const options = question.type === "multiple_choice" ? question.options.join(" ") : "";
  return [
    question.text,
    options,
    String(question.correctAnswer),
    QUESTION_TYPE_LABELS[question.type],
  ]
    .join(" ")
    .toLowerCase();
}

/**
 * Returns the questions that match `query`, in their original order. Matching is
 * case-insensitive, and every word in the query must appear somewhere in the question.
 * An empty query matches everything.
 */
export function filterQuestions(
  questions: readonly QuestionDraft[],
  query: string,
): QuestionDraft[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [...questions];
  }
  return questions.filter((question) => {
    const haystack = searchableText(question);
    return words.every((word) => haystack.includes(word));
  });
}
