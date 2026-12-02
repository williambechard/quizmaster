// Persistence interface for games, results, the join log, and the audit log (plan 004).
// The Supabase implementation writes to the database. The in-memory one is for tests.
import type { AuditEntry } from "../services/rooms/roomService";
import type { JoinLogRow } from "../services/joinLog/joinLog";

export interface GameRow {
  id: string;
  roomCode: string;
  questionSetSlug: string;
  rounds: number;
  timeLimitSeconds: number;
  teamCount: number;
  createdAt: string;
}

export interface GameResultRecord {
  gameId: string;
  endedAt: string;
  standings: { teamId: number; name: string; total: number; rank: number }[];
  teams: { teamId: number; name: string }[];
  players: {
    playerId: string;
    teamId: number;
    displayName: string;
    points: number;
    bestStreak: number;
    correctCount: number;
    joinedAt: string;
  }[];
  bonuses: {
    roundNumber: number;
    bonusKey: string;
    teamId: number;
    teamName: string;
    points: number;
  }[];
}

export interface PersistenceStore {
  insertGame(row: GameRow): Promise<void>;
  insertJoinLog(row: JoinLogRow): Promise<void>;
  saveGameResult(record: GameResultRecord): Promise<void>;
  insertAudit(entry: AuditEntry): Promise<void>;
}

export interface MemoryPersistence extends PersistenceStore {
  readonly games: GameRow[];
  readonly results: GameResultRecord[];
  readonly joinLogs: JoinLogRow[];
  readonly audits: AuditEntry[];
}

export function createMemoryPersistence(): MemoryPersistence {
  const games: GameRow[] = [];
  const results: GameResultRecord[] = [];
  const joinLogs: JoinLogRow[] = [];
  const audits: AuditEntry[] = [];
  return {
    games,
    results,
    joinLogs,
    audits,
    async insertGame(row) {
      games.push(row);
    },
    async insertJoinLog(row) {
      joinLogs.push(row);
    },
    async saveGameResult(record) {
      results.push(record);
    },
    async insertAudit(entry) {
      audits.push(entry);
    },
  };
}
