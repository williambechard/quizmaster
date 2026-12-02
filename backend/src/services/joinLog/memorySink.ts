// In-memory join log sink. Kept for tests and as a bounded view of recent attempts. The
// database write happens through the write queue in server.ts.
import type { JoinLogRow, JoinLogSink } from "./joinLog";

const MAX_ROWS = 5000;

export interface MemoryJoinLogSink extends JoinLogSink {
  readonly rows: readonly JoinLogRow[];
}

export function createMemoryJoinLogSink(): MemoryJoinLogSink {
  const rows: JoinLogRow[] = [];
  return {
    rows,
    write(row) {
      rows.push(row);
      if (rows.length > MAX_ROWS) {
        rows.shift();
      }
    },
  };
}
