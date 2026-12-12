// HTTP calls from the dashboard to the backend (design/04_realtime_protocol.md, plan 002).
export interface CreatedRoom {
  roomCode: string;
  hostToken: string;
  joinPath: string;
}

export type CreateRoomOutcome = { ok: true; room: CreatedRoom } | { ok: false; error: string };

export interface QuestionSetSummary {
  id: string;
  title: string;
  questionCount: number;
}

export async function listQuestionSets(): Promise<QuestionSetSummary[]> {
  const response = await fetch(`${import.meta.env.VITE_SERVER_URL}/question-sets`);
  return response.ok ? ((await response.json()) as QuestionSetSummary[]) : [];
}

/** The most rounds a game can have: the set's question count, and never more than the form allows. */
export const MAX_ROUNDS = 50;

export function maxRoundsFor(sets: QuestionSetSummary[], setId: string): number {
  const count = sets.find((set) => set.id === setId)?.questionCount;
  return count === undefined ? MAX_ROUNDS : Math.min(MAX_ROUNDS, Math.max(1, count));
}

export async function createRoom(
  rounds: number,
  timeLimitSeconds: number,
  setId: string,
): Promise<CreateRoomOutcome> {
  const response = await fetch(`${import.meta.env.VITE_SERVER_URL}/rooms`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ rounds, timeLimitSeconds, setId }),
  });
  if (response.status === 201) {
    return { ok: true, room: (await response.json()) as CreatedRoom };
  }
  const body = (await response.json().catch(() => ({}))) as { error?: string };
  return { ok: false, error: body.error ?? "unknown" };
}

/** Full URL the QR code opens. The player app reads the code from the path. */
export function joinUrl(joinPath: string): string {
  return `${import.meta.env.VITE_PLAYER_APP_URL}${joinPath}`;
}

/** Base URL of the player app, as shown on the projector for players to type in. */
export function playerAppUrl(): string {
  return import.meta.env.VITE_PLAYER_APP_URL;
}

/** The projector view for a room. The host token rides in the fragment, as on the host page. */
export function projectorUrl(roomCode: string, hostToken: string | null): string {
  const base = `${window.location.origin}/room/${roomCode}/screen`;
  return hostToken ? `${base}#token=${encodeURIComponent(hostToken)}` : base;
}
