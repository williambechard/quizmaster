// Question sets for room creation and game start (plan 004, decision 1).
// Sets come from Supabase and are refreshed on a timer. When the database has no active sets,
// the bundled sample set is used and a log line says so.
import type { QuestionSet } from "@quiz/shared";

export interface QuestionSetSummary {
  id: string;
  title: string;
  questionCount: number;
}

export interface QuestionSetSource {
  get(setId: string): QuestionSet | undefined;
  list(): QuestionSetSummary[];
}

export function staticQuestionSets(sets: Record<string, QuestionSet>): QuestionSetSource {
  return {
    get: (setId) => sets[setId],
    list: () =>
      Object.entries(sets).map(([id, set]) => ({
        id,
        title: set.title,
        questionCount: set.questions.length,
      })),
  };
}

export interface QuestionSetCache extends QuestionSetSource {
  origin(): "database" | "fallback";
  refresh(): Promise<void>;
}

export interface QuestionSetCacheDeps {
  load(): Promise<Record<string, QuestionSet>>;
  fallback: Record<string, QuestionSet>;
  log(message: string): void;
}

export function createQuestionSetCache(deps: QuestionSetCacheDeps): QuestionSetCache {
  let current: Record<string, QuestionSet> = deps.fallback;
  let origin: "database" | "fallback" = "fallback";

  return {
    get: (setId) => current[setId],
    list: () => staticQuestionSets(current).list(),
    origin: () => origin,
    async refresh() {
      try {
        const loaded = await deps.load();
        if (Object.keys(loaded).length > 0) {
          current = loaded;
          origin = "database";
        } else {
          current = deps.fallback;
          origin = "fallback";
          deps.log("No active question sets in the database. Using the bundled sample set.");
        }
      } catch (error) {
        const reason = error instanceof Error ? error.message : "unknown error";
        deps.log(`Question set refresh failed; keeping the current sets. ${reason}`);
      }
    },
  };
}
