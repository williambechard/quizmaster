// Join attempt log (design/05_data_model.md, design/06_rooms_and_joining.md).
// Records every attempt with the server time and outcome. The raw client IP goes in and
// only its keyed hash comes out. The storage sink is injected, so the Supabase-backed
// sink can be added later without changing this module.
import type { JoinOutcome } from "@quiz/shared";

export interface JoinAttempt {
  roomId: string | null;
  outcome: JoinOutcome;
  displayName: string | null;
  clientIp: string;
}

export interface JoinLogRow {
  attemptedAt: string;
  roomId: string | null;
  outcome: JoinOutcome;
  displayName: string | null;
  ipHash: string;
}

export interface JoinLogSink {
  write(row: JoinLogRow): void;
}

export interface JoinLogDeps {
  sink: JoinLogSink;
  now: () => Date;
  hashIp: (clientIp: string) => string;
}

export interface JoinLog {
  record(attempt: JoinAttempt): void;
}

export function createJoinLog(deps: JoinLogDeps): JoinLog {
  return {
    record(attempt) {
      // A wrong code matched no room, and its text is never stored (design/06).
      const isWrongCode = attempt.outcome === "wrong_code";
      deps.sink.write({
        attemptedAt: deps.now().toISOString(),
        roomId: isWrongCode ? null : attempt.roomId,
        outcome: attempt.outcome,
        displayName: isWrongCode ? null : attempt.displayName,
        ipHash: deps.hashIp(attempt.clientIp),
      });
    },
  };
}
