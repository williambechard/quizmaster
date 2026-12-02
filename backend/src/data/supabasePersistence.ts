// Supabase implementation of the persistence interface. Uses the service role key, so it runs
// on the backend only (design/17_security.md). Every write is an upsert or an insert keyed on
// IDs the backend generates, so a retried write cannot create a duplicate.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import WebSocket from "ws";
import { questionSetSchema, type QuestionSet } from "@quiz/shared";
import type { AuditEntry } from "../services/rooms/roomService";
import type { JoinLogRow } from "../services/joinLog/joinLog";
import type { GameResultRecord, GameRow, PersistenceStore } from "./persistence";
import { deterministicUuid } from "./uuid";

type ClientOptions = NonNullable<Parameters<typeof createClient>[2]>;
type RealtimeTransport = NonNullable<NonNullable<ClientOptions["realtime"]>["transport"]>;

export function createServiceClient(url: string, serviceRoleKey: string): SupabaseClient {
  // The backend never uses realtime. The transport is passed explicitly because the realtime
  // client connects at construction, and Node 20 has no built-in WebSocket (Node 22 does).
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    realtime: { transport: WebSocket as unknown as RealtimeTransport },
  });
}

interface PostgrestFailure {
  message: string;
  code?: string;
}

function ensureOk(error: PostgrestFailure | null): void {
  if (error) {
    throw Object.assign(new Error(error.message), { code: error.code });
  }
}

interface QuestionRow {
  external_id: string;
  position: number;
  type: "true_false" | "multiple_choice" | "numeric";
  text: string;
  options: unknown;
  correct_answer: string;
  numeric_tolerance: number | string;
  time_limit_seconds: number | null;
  base_points: number | null;
}

interface SetRow {
  slug: string;
  title: string;
  questions: QuestionRow[];
}

/** Maps one database question to the shape the game uses. */
function toQuestion(row: QuestionRow): unknown {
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
      tolerance: Number(row.numeric_tolerance),
    };
  }
  if (row.type === "multiple_choice") {
    return {
      ...base,
      type: "multiple_choice",
      options: row.options,
      correctAnswer: row.correct_answer,
    };
  }
  return { ...base, type: "true_false", correctAnswer: row.correct_answer };
}

export interface SupabasePersistence extends PersistenceStore {
  /** Active question sets keyed by slug. Invalid sets are skipped and reported through onInvalid. */
  loadQuestionSets(
    onInvalid: (slug: string, reason: string) => void,
  ): Promise<Record<string, QuestionSet>>;
}

export function createSupabasePersistence(client: SupabaseClient): SupabasePersistence {
  return {
    async loadQuestionSets(onInvalid) {
      const { data, error } = await client
        .from("question_sets")
        .select(
          "slug, title, questions(external_id, position, type, text, options, correct_answer, numeric_tolerance, time_limit_seconds, base_points)",
        )
        .eq("is_active", true);
      ensureOk(error);

      const sets: Record<string, QuestionSet> = {};
      for (const row of (data ?? []) as unknown as SetRow[]) {
        const questions = [...row.questions]
          .sort((a, b) => a.position - b.position)
          .map(toQuestion);
        const parsed = questionSetSchema.safeParse({ title: row.title, questions });
        if (parsed.success) {
          sets[row.slug] = parsed.data;
        } else {
          onInvalid(row.slug, parsed.error.issues.map((issue) => issue.message).join("; "));
        }
      }
      return sets;
    },

    async insertGame(row: GameRow) {
      const { error } = await client.from("games").upsert(
        {
          id: row.id,
          room_code: row.roomCode,
          question_set_slug: row.questionSetSlug,
          rounds: row.rounds,
          time_limit_seconds: row.timeLimitSeconds,
          team_count: row.teamCount,
          created_at: row.createdAt,
        },
        { onConflict: "id" },
      );
      ensureOk(error);
    },

    async insertJoinLog(row: JoinLogRow) {
      const { error } = await client.from("join_log").insert({
        attempted_at: row.attemptedAt,
        room_id: row.roomId,
        outcome: row.outcome,
        display_name: row.displayName,
        ip_hash: row.ipHash,
      });
      ensureOk(error);
    },

    async saveGameResult(record: GameResultRecord) {
      const gameUpdate = await client
        .from("games")
        .update({ ended_at: record.endedAt })
        .eq("id", record.gameId);
      ensureOk(gameUpdate.error);

      const standings = await client.from("game_results").upsert(
        record.standings.map((row) => ({
          id: deterministicUuid(`${record.gameId}:team:${row.teamId}`),
          game_id: record.gameId,
          team_id: row.teamId,
          team_name: row.name,
          team_points: row.total,
          final_rank: row.rank,
        })),
        { onConflict: "id" },
      );
      ensureOk(standings.error);

      const players = await client.from("player_results").upsert(
        record.players.map((row) => ({
          id: deterministicUuid(`${record.gameId}:player:${row.playerId}`),
          game_id: record.gameId,
          player_id: row.playerId,
          team_id: row.teamId,
          display_name: row.displayName,
          points: row.points,
          best_streak: row.bestStreak,
          correct_count: row.correctCount,
          joined_at: row.joinedAt,
        })),
        { onConflict: "id" },
      );
      ensureOk(players.error);

      if (record.bonuses.length > 0) {
        const bonuses = await client.from("bonus_events").upsert(
          record.bonuses.map((row, index) => ({
            id: deterministicUuid(
              `${record.gameId}:bonus:${index}:${row.bonusKey}:${row.roundNumber}`,
            ),
            game_id: record.gameId,
            round_number: row.roundNumber,
            bonus_key: row.bonusKey,
            team_id: row.teamId,
            team_name: row.teamName,
            points: row.points,
          })),
          { onConflict: "id" },
        );
        ensureOk(bonuses.error);
      }
    },

    async insertAudit(entry: AuditEntry) {
      const { error } = await client.from("audit_log").insert({
        action: entry.action,
        target: entry.roomCode,
        detail: entry.detail,
        created_at: entry.at,
      });
      ensureOk(error);
    },
  };
}
