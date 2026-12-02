// In-memory results store (plan 003, decision 9). The Supabase writer replaces this in the
// persistence plan and keeps the same write() shape.
import type { GameRecord, ResultsWriter } from "./gameSession";

export interface MemoryResultsStore extends ResultsWriter {
  readonly records: readonly GameRecord[];
}

export function createMemoryResultsStore(): MemoryResultsStore {
  const records: GameRecord[] = [];
  return {
    records,
    write(record) {
      records.push(record);
    },
  };
}
