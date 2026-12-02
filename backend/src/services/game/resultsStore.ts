// In-memory results store, kept for tests and as a bounded record of recent games. The
// database write happens through the write queue in server.ts.
import type { GameResultRecord } from "../../data/persistence";
import type { ResultsWriter } from "./gameSession";

const MAX_RECORDS = 500;

export interface MemoryResultsStore extends ResultsWriter {
  readonly records: readonly GameResultRecord[];
}

export function createMemoryResultsStore(): MemoryResultsStore {
  const records: GameResultRecord[] = [];
  return {
    records,
    write(record) {
      records.push(record);
      if (records.length > MAX_RECORDS) {
        records.shift();
      }
    },
  };
}
