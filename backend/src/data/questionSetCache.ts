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
  /** Longest wait for a database read before keeping the current sets. */
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 10_000;

function withTimeout<T>(work: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`timed out after ${timeoutMs} ms`)), timeoutMs);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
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
        const loaded = await withTimeout(deps.load(), deps.timeoutMs ?? DEFAULT_TIMEOUT_MS);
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
