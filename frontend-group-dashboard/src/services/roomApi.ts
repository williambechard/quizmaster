// HTTP calls from the dashboard to the backend (design/04_realtime_protocol.md, plan 002).
export interface CreatedRoom {
  roomCode: string;
  hostToken: string;
  joinPath: string;
}

export type CreateRoomOutcome = { ok: true; room: CreatedRoom } | { ok: false; error: string };

export async function createRoom(
  rounds: number,
  timeLimitSeconds: number,
): Promise<CreateRoomOutcome> {
  const response = await fetch(`${import.meta.env.VITE_SERVER_URL}/rooms`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ rounds, timeLimitSeconds }),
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
