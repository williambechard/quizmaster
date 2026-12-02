// In-memory join log sink. Rows are lost on restart (decision 5 in plan 002).
// The Supabase-backed sink replaces this in the persistence plan.
import type { JoinLogRow, JoinLogSink } from "./joinLog";

export interface MemoryJoinLogSink extends JoinLogSink {
  readonly rows: readonly JoinLogRow[];
}

export function createMemoryJoinLogSink(): MemoryJoinLogSink {
  const rows: JoinLogRow[] = [];
  return {
    rows,
    write(row) {
      rows.push(row);
    },
  };
}
