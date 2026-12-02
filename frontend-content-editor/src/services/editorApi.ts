// Data access for the content editor (plan 005). Every call uses the signed-in editor's
// session, so row level security decides what is allowed. Nothing here uses the service role.
import {
  fromQuestionRows,
  toQuestionRows,
  type QuestionDraft,
  type QuestionRow,
} from "@quiz/shared";
import { supabase } from "./supabase";

export type EditorRole = "admin" | "editor";

export interface SetSummary {
  id: string;
  slug: string;
  title: string;
  isActive: boolean;
  questionCount: number;
  createdBy: string | null;
}

export interface SetDetail {
  id: string;
  slug: string;
  title: string;
  isActive: boolean;
  createdBy: string | null;
  questions: QuestionDraft[];
}

export interface EditorRecord {
  id: string;
  email: string;
  role: EditorRole;
  isActive: boolean;
}

export interface GameSummary {
  id: string;
  roomCode: string;
  questionSetSlug: string;
  createdAt: string;
  endedAt: string | null;
}

export interface GameTeamRow {
  teamName: string;
  teamPoints: number;
  finalRank: number;
}

export interface GamePlayerRow {
  displayName: string;
  teamId: number;
  points: number;
  correctCount: number;
  bestStreak: number;
}

/** Message the editor app shows when a database call is refused or fails. */
function failure(error: { message: string } | null): string | null {
  return error ? error.message : null;
}

export async function signInWithGoogle(): Promise<string | null> {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: window.location.origin },
  });
  return failure(error);
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}

/** Links the signed-in user to their editor row and returns the role, or null if not an editor. */
export async function claimEditorRole(): Promise<EditorRole | null> {
  const { data, error } = await supabase.rpc("claim_editor");
  if (error || typeof data !== "string") {
    return null;
  }
  return data === "admin" || data === "editor" ? data : null;
}

export async function listSets(): Promise<SetSummary[]> {
  const { data, error } = await supabase
    .from("question_sets")
    .select("id, slug, title, is_active, created_by, questions(id)")
    .order("created_at", { ascending: false });
  if (error || !data) {
    return [];
  }
  return data.map((row) => ({
    id: row.id as string,
    slug: row.slug as string,
    title: row.title as string,
    isActive: row.is_active as boolean,
    createdBy: (row.created_by as string | null) ?? null,
    questionCount: Array.isArray(row.questions) ? row.questions.length : 0,
  }));
}

export async function loadSet(setId: string): Promise<SetDetail | null> {
  const { data, error } = await supabase
    .from("question_sets")
    .select(
      "id, slug, title, is_active, created_by, questions(external_id, position, type, text, options, correct_answer, numeric_tolerance, time_limit_seconds, base_points)",
    )
    .eq("id", setId)
    .single();
  if (error || !data) {
    return null;
  }
  return {
    id: data.id as string,
    slug: data.slug as string,
    title: data.title as string,
    isActive: data.is_active as boolean,
    createdBy: (data.created_by as string | null) ?? null,
    questions: fromQuestionRows((data.questions ?? []) as unknown as QuestionRow[]),
  };
}

/** Creates an unpublished set owned by the signed-in editor. */
export async function createSet(
  slug: string,
  title: string,
  userId: string,
): Promise<{ id: string } | { error: string }> {
  const { data, error } = await supabase
    .from("question_sets")
    .insert({ slug, title, is_active: false, created_by: userId })
    .select("id")
    .single();
  if (error || !data) {
    return { error: failure(error) ?? "The set could not be created." };
  }
  return { id: data.id as string };
}

/** Saves the title and the full question list. The replacement runs in one database transaction. */
export async function saveSet(
  setId: string,
  title: string,
  questions: QuestionDraft[],
): Promise<string | null> {
  const titleUpdate = await supabase.from("question_sets").update({ title }).eq("id", setId);
  if (titleUpdate.error) {
    return failure(titleUpdate.error);
  }
  const replaced = await supabase.rpc("replace_questions", {
    p_set_id: setId,
    p_questions: toQuestionRows(questions),
  });
  return failure(replaced.error);
}

export async function setPublished(setId: string, published: boolean): Promise<string | null> {
  const { error } = await supabase
    .from("question_sets")
    .update({ is_active: published })
    .eq("id", setId);
  return failure(error);
}

export async function listEditors(): Promise<EditorRecord[]> {
  const { data, error } = await supabase
    .from("editors")
    .select("id, email, role, is_active")
    .order("email");
  if (error || !data) {
    return [];
  }
  return data.map((row) => ({
    id: row.id as string,
    email: row.email as string,
    role: row.role as EditorRole,
    isActive: row.is_active as boolean,
  }));
}

export async function addEditor(email: string, role: EditorRole): Promise<string | null> {
  const { error } = await supabase
    .from("editors")
    .insert({ email: email.trim().toLowerCase(), role });
  return failure(error);
}

export async function updateEditor(
  editorId: string,
  change: { role?: EditorRole; isActive?: boolean },
): Promise<string | null> {
  const payload: Record<string, unknown> = {};
  if (change.role !== undefined) payload.role = change.role;
  if (change.isActive !== undefined) payload.is_active = change.isActive;
  const { error } = await supabase.from("editors").update(payload).eq("id", editorId);
  return failure(error);
}

export async function listGames(): Promise<GameSummary[]> {
  const { data, error } = await supabase
    .from("games")
    .select("id, room_code, question_set_slug, created_at, ended_at")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error || !data) {
    return [];
  }
  return data.map((row) => ({
    id: row.id as string,
    roomCode: row.room_code as string,
    questionSetSlug: row.question_set_slug as string,
    createdAt: row.created_at as string,
    endedAt: (row.ended_at as string | null) ?? null,
  }));
}

export async function loadGameResults(
  gameId: string,
): Promise<{ teams: GameTeamRow[]; players: GamePlayerRow[] }> {
  const [teams, players] = await Promise.all([
    supabase
      .from("game_results")
      .select("team_name, team_points, final_rank")
      .eq("game_id", gameId)
      .order("final_rank"),
    supabase
      .from("player_results")
      .select("display_name, team_id, points, correct_count, best_streak")
      .eq("game_id", gameId)
      .order("points", { ascending: false }),
  ]);
  return {
    teams: (teams.data ?? []).map((row) => ({
      teamName: row.team_name as string,
      teamPoints: row.team_points as number,
      finalRank: row.final_rank as number,
    })),
    players: (players.data ?? []).map((row) => ({
      displayName: row.display_name as string,
      teamId: row.team_id as number,
      points: row.points as number,
      correctCount: row.correct_count as number,
      bestStreak: row.best_streak as number,
    })),
  };
}

/** Imports a checked CSV set. Creates the set, or replaces the questions of a set the editor may change. */
export async function importQuestionSet(
  slug: string,
  title: string,
  questions: QuestionDraft[],
  userId: string,
  role: EditorRole,
): Promise<{ id: string } | { error: string }> {
  const existing = await supabase
    .from("question_sets")
    .select("id, created_by")
    .eq("slug", slug)
    .maybeSingle();
  if (existing.error) {
    return { error: existing.error.message };
  }
  if (existing.data) {
    const id = existing.data.id as string;
    const owner = (existing.data.created_by as string | null) ?? null;
    if (role !== "admin" && owner !== userId) {
      return { error: "A set with this short name belongs to another editor." };
    }
    const error = await saveSet(id, title, questions);
    return error ? { error } : { id };
  }
  const created = await createSet(slug, title, userId);
  if ("error" in created) {
    return created;
  }
  const error = await saveSet(created.id, title, questions);
  return error ? { error } : { id: created.id };
}
