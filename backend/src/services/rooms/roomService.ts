// Room lifecycle and lobby rules (design/06_rooms_and_joining.md). Pure in-memory state,
// with the clock and join log injected so every rule can be tested with a fake clock.
import { randomUUID } from "node:crypto";
import type { QuestionSet, RoomSettings, RoomState, TeamView } from "@quiz/shared";
import type { AppConfig } from "../../config/loadConfig";
import { staticQuestionSets, type QuestionSetSource } from "../../data/questionSetCache";
import type { GameRow } from "../../data/persistence";
import { assignTeam, dealTeams, teamCountForPlayers } from "../../engine/teams/teamAssignment";
import { generateRoomCode } from "../../security/roomCode";
import { containsProfanity } from "../../security/profanity";
import { createRateLimiter } from "../../security/rateLimiter";
import { generateToken, hashToken, tokenMatchesHash } from "../../security/tokens";
import type { JoinLog } from "../joinLog/joinLog";

const MINUTE_MS = 60_000;

interface Seat {
  id: string;
  displayName: string;
  teamId: number;
  joinedAt: string;
  tokenHash: string;
  socketId: string | null;
  disconnectedAt: number | null;
}

interface Room {
  id: string;
  code: string;
  phase: "lobby" | "started";
  hostTokenHash: string;
  hostSocketId: string | null;
  hostLastSeenAt: number;
  emptySince: number | null;
  settings: { rounds: number; timeLimitSeconds: number; setId: string };
  teamCount: number;
  seats: Seat[];
  version: number;
}

export interface AuditEntry {
  at: string;
  action: string;
  roomCode: string;
  detail: Record<string, string>;
}

export type CreateRoomResult =
  | { ok: true; roomCode: string; hostToken: string }
  | {
      ok: false;
      error:
        | "room_creation_disabled"
        | "rate_limited"
        | "too_many_rooms"
        | "unknown_question_set"
        | "too_many_rounds";
    };

export type JoinResult =
  | { ok: true; roomCode: string; playerId: string; playerToken: string; teamId: number }
  | {
      ok: false;
      error: "join_refused" | "room_full" | "name_rejected" | "name_not_allowed" | "rate_limited";
    };

export type ResumeResult =
  | { ok: true; roomCode: string; playerId: string; teamId: number }
  | { ok: false; error: "resume_refused" };

export type HostResult =
  | { ok: true }
  | {
      ok: false;
      error: "forbidden" | "not_found" | "already_started" | "not_in_lobby" | "no_players";
    };

export type RemoveResult =
  | { ok: true; removedSocketId: string | null }
  | {
      ok: false;
      error: "forbidden" | "not_found" | "not_in_lobby" | "seat_not_found";
    };

export type ResetResult =
  | { ok: true }
  | {
      ok: false;
      error: "forbidden" | "not_found" | "not_started" | "unknown_question_set" | "too_many_rounds";
    };

export interface SweepResult {
  closed: RoomState[];
  changed: string[];
}

export interface RoomHooks {
  onGameCreated?(row: GameRow): void;
  onAudit?(entry: AuditEntry): void;
}

export interface RoomServiceDeps {
  config: AppConfig;
  creationEnabled: boolean;
  joinLog: JoinLog;
  now: () => number;
  /** Where question sets come from. Defaults to the bundled sample set. */
  questionSets?: QuestionSetSource;
  /** Persistence hooks. Optional, so the rules can run without a database. */
  hooks?: RoomHooks;
}

export interface RoomService {
  createRoom(input: {
    clientIp: string;
    rounds: number;
    timeLimitSeconds: number;
    setId: string;
  }): CreateRoomResult;
  joinRoom(input: { clientIp: string; roomCode: string; displayName: string }): JoinResult;
  resumePlayer(input: { roomCode: string; playerToken: string }): ResumeResult;
  attachPlayerSocket(roomCode: string, playerId: string, socketId: string): void;
  attachHostSocket(roomCode: string, hostToken: string, socketId: string): HostResult;
  touchHost(socketId: string): void;
  startRoom(roomCode: string, hostToken: string): HostResult;
  removeSeat(roomCode: string, hostToken: string, playerId: string): RemoveResult;
  /** Puts a started room back in the lobby with the same code and seats, and the new settings. */
  resetRoom(roomCode: string, hostToken: string, settings: RoomSettings): ResetResult;
  detachSocket(socketId: string): string[];
  snapshot(roomCode: string): RoomState | null;
  sweep(): SweepResult;
  auditLog(): readonly AuditEntry[];
  gameSetup(roomCode: string): GameSetup | null;
  connectedPlayerIds(roomCode: string): ReadonlySet<string>;
  socketIdForPlayer(roomCode: string, playerId: string): string | null;
}

export interface GameSetup {
  gameId: string;
  setId: string;
  rounds: number;
  timeLimitSeconds: number;
  set: QuestionSet;
  teams: { id: number; name: string; color: string; emblem: string }[];
  players: { id: string; teamId: number; displayName: string; joinedAt: string }[];
}

/** Trims, drops control and invisible format characters, collapses spaces, and enforces 1 to 20 characters. */
export function sanitizeDisplayName(raw: string): string | null {
  // \p{Cc} is control characters; \p{Cf} is invisible format characters such as zero-width spaces
  // and right-to-left overrides, which can hide a name or spoof its direction.
  const printable = raw.replace(/[\p{Cc}\p{Cf}]/gu, "");
  const name = printable.trim().replace(/\s+/g, " ");
  return name.length >= 1 && name.length <= 20 ? name : null;
}

export function containsBlockedTerm(name: string, blocklist: readonly string[]): boolean {
  // Whole words only, so "butt" blocks "Butt" but not "Buttercup". Punctuation counts as a space.
  const words = ` ${normaliseWords(name)} `;
  return blocklist.some((term) => {
    const normalised = normaliseWords(term);
    return normalised.length > 0 && words.includes(` ${normalised} `);
  });
}

function normaliseWords(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function createRoomService(deps: RoomServiceDeps): RoomService {
  const { config, joinLog, now } = deps;
  const questionSets: QuestionSetSource =
    deps.questionSets ?? staticQuestionSets(config.questionSets);
  const hooks = deps.hooks ?? {};
  const rules = config.game.rooms;
  const limits = config.game.limits;
  const tiers = config.game.teamTiers;
  const graceMs = rules.reconnectGraceSeconds * 1000;
  const rooms = new Map<string, Room>();
  const audit: AuditEntry[] = [];
  const createLimiter = createRateLimiter({
    limit: limits.maxRoomCreatesPerIpPerHour,
    windowMs: 60 * MINUTE_MS,
    now,
  });
  const wrongCodeLimiter = createRateLimiter({
    limit: limits.wrongCodeAttemptsPerTenMinutes,
    windowMs: 10 * MINUTE_MS,
    now,
  });

  function nowIso(): string {
    return new Date(now()).toISOString();
  }

  function logAudit(action: string, roomCode: string, detail: Record<string, string> = {}): void {
    const entry: AuditEntry = { at: nowIso(), action, roomCode, detail };
    audit.push(entry);
    hooks.onAudit?.(entry);
  }

  function activeSeats(room: Room): Seat[] {
    return room.seats;
  }

  function teamsFor(room: Room): TeamView[] {
    return config.teams.teams.slice(0, room.teamCount).map((team) => ({
      id: team.id,
      name: team.name,
      color: team.color,
      emblem: team.emblem,
      memberCount: room.seats.filter((seat) => seat.teamId === team.id).length,
    }));
  }

  function toState(room: Room, phase: RoomState["phase"] = room.phase): RoomState {
    return {
      roomCode: room.code,
      phase,
      version: room.version,
      maxPlayers: rules.maxPlayersPerRoom,
      settings: { ...room.settings },
      teams: teamsFor(room),
      players: room.seats.map((seat) => ({
        id: seat.id,
        displayName: seat.displayName,
        teamId: seat.teamId,
        joinedAt: seat.joinedAt,
        connected: seat.socketId !== null,
      })),
    };
  }

  function rebalanceAll(room: Room): void {
    const teams = dealTeams(room.seats.length, room.teamCount);
    room.seats.forEach((seat, index) => {
      seat.teamId = teams[index] ?? 1;
    });
  }

  /** Recalculates the team count after a seat is added or removed, rebalancing when it changes. */
  function syncTeamCount(room: Room): void {
    const count = teamCountForPlayers(tiers, room.seats.length);
    if (count !== room.teamCount) {
      room.teamCount = count;
      rebalanceAll(room);
    }
  }

  function findRoom(roomCode: string): Room | undefined {
    return rooms.get(roomCode);
  }

  function findSeatByToken(room: Room, playerToken: string): Seat | undefined {
    return room.seats.find((seat) => tokenMatchesHash(playerToken, seat.tokenHash));
  }

  function findSeatBySocket(socketId: string): { room: Room; seat: Seat } | undefined {
    for (const room of rooms.values()) {
      const seat = room.seats.find((candidate) => candidate.socketId === socketId);
      if (seat) {
        return { room, seat };
      }
    }
    return undefined;
  }

  function openRoomCount(): number {
    return rooms.size;
  }

  return {
    createRoom({ clientIp, rounds, timeLimitSeconds, setId }) {
      if (!deps.creationEnabled) {
        return { ok: false, error: "room_creation_disabled" };
      }
      if (createLimiter.isLimited(clientIp)) {
        return { ok: false, error: "rate_limited" };
      }
      const set = questionSets.get(setId);
      if (!set) {
        return { ok: false, error: "unknown_question_set" };
      }
      // A game can't have more rounds than the set has questions.
      if (rounds > set.questions.length) {
        return { ok: false, error: "too_many_rounds" };
      }
      if (openRoomCount() >= limits.maxActiveRooms) {
        return { ok: false, error: "too_many_rooms" };
      }
      createLimiter.record(clientIp);

      const roomCode = generateRoomCode(rules.roomCodeLength, (code) => rooms.has(code));
      const hostToken = generateToken();
      const room: Room = {
        id: randomUUID(),
        code: roomCode,
        phase: "lobby",
        hostTokenHash: hashToken(hostToken),
        hostSocketId: null,
        hostLastSeenAt: now(),
        emptySince: now(),
        settings: { rounds, timeLimitSeconds, setId },
        teamCount: teamCountForPlayers(tiers, 0),
        seats: [],
        version: 1,
      };
      rooms.set(roomCode, room);
      logAudit("room.created", roomCode, { rounds: String(rounds) });
      hooks.onGameCreated?.({
        id: room.id,
        roomCode,
        questionSetSlug: setId,
        rounds,
        timeLimitSeconds,
        teamCount: room.teamCount,
        createdAt: nowIso(),
      });
      return { ok: true, roomCode, hostToken };
    },

    joinRoom({ clientIp, roomCode: rawCode, displayName: rawName }) {
      const roomCode = rawCode.trim().toUpperCase();
      if (wrongCodeLimiter.isLimited(clientIp)) {
        joinLog.record({ roomId: null, outcome: "rate_limited", displayName: null, clientIp });
        return { ok: false, error: "rate_limited" };
      }

      const room = findRoom(roomCode);
      if (!room) {
        wrongCodeLimiter.record(clientIp);
        joinLog.record({ roomId: null, outcome: "wrong_code", displayName: null, clientIp });
        return { ok: false, error: "join_refused" };
      }
      if (room.phase !== "lobby") {
        joinLog.record({ roomId: room.id, outcome: "room_started", displayName: null, clientIp });
        return { ok: false, error: "join_refused" };
      }

      const name = sanitizeDisplayName(rawName);
      if (name === null) {
        joinLog.record({ roomId: room.id, outcome: "name_rejected", displayName: null, clientIp });
        return { ok: false, error: "name_rejected" };
      }
      if (containsBlockedTerm(name, config.blocklist) || containsProfanity(name)) {
        joinLog.record({ roomId: room.id, outcome: "name_rejected", displayName: null, clientIp });
        return { ok: false, error: "name_not_allowed" };
      }
      if (activeSeats(room).length >= rules.maxPlayersPerRoom) {
        joinLog.record({ roomId: room.id, outcome: "room_full", displayName: null, clientIp });
        return { ok: false, error: "room_full" };
      }

      const playerToken = generateToken();
      const seat: Seat = {
        id: randomUUID(),
        displayName: name,
        teamId: 1,
        joinedAt: nowIso(),
        tokenHash: hashToken(playerToken),
        socketId: null,
        disconnectedAt: null,
      };
      const previousCount = room.teamCount;
      room.seats.push(seat);
      syncTeamCount(room);
      if (room.teamCount === previousCount) {
        seat.teamId = assignTeam(
          room.seats.filter((candidate) => candidate !== seat),
          room.teamCount,
        );
      }
      room.version += 1;
      joinLog.record({ roomId: room.id, outcome: "accepted", displayName: name, clientIp });
      return {
        ok: true,
        roomCode: room.code,
        playerId: seat.id,
        playerToken,
        teamId: seat.teamId,
      };
    },

    resumePlayer({ roomCode: rawCode, playerToken }) {
      const room = findRoom(rawCode.trim().toUpperCase());
      if (!room) {
        return { ok: false, error: "resume_refused" };
      }
      const seat = findSeatByToken(room, playerToken);
      if (!seat) {
        return { ok: false, error: "resume_refused" };
      }
      const expired =
        seat.socketId === null &&
        seat.disconnectedAt !== null &&
        now() - seat.disconnectedAt > graceMs;
      if (expired) {
        return { ok: false, error: "resume_refused" };
      }
      return { ok: true, roomCode: room.code, playerId: seat.id, teamId: seat.teamId };
    },

    attachPlayerSocket(roomCode, playerId, socketId) {
      const room = findRoom(roomCode);
      const seat = room?.seats.find((candidate) => candidate.id === playerId);
      if (!room || !seat) {
        return;
      }
      seat.socketId = socketId;
      seat.disconnectedAt = null;
      room.emptySince = null;
      room.version += 1;
    },

    attachHostSocket(roomCode, hostToken, socketId) {
      const room = findRoom(roomCode);
      if (!room) {
        return { ok: false, error: "not_found" };
      }
      if (!tokenMatchesHash(hostToken, room.hostTokenHash)) {
        return { ok: false, error: "forbidden" };
      }
      room.hostSocketId = socketId;
      room.hostLastSeenAt = now();
      return { ok: true };
    },

    touchHost(socketId) {
      for (const room of rooms.values()) {
        if (room.hostSocketId === socketId) {
          room.hostLastSeenAt = now();
        }
      }
    },

    startRoom(roomCode, hostToken) {
      const room = findRoom(roomCode);
      if (!room) {
        return { ok: false, error: "not_found" };
      }
      if (!tokenMatchesHash(hostToken, room.hostTokenHash)) {
        return { ok: false, error: "forbidden" };
      }
      if (room.phase === "started") {
        return { ok: false, error: "already_started" };
      }
      if (room.seats.length === 0) {
        return { ok: false, error: "no_players" };
      }
      room.phase = "started";
      room.version += 1;
      logAudit("game.started", room.code, { players: String(room.seats.length) });
      return { ok: true };
    },

    removeSeat(roomCode, hostToken, playerId) {
      const room = findRoom(roomCode);
      if (!room) {
        return { ok: false, error: "not_found" };
      }
      if (!tokenMatchesHash(hostToken, room.hostTokenHash)) {
        return { ok: false, error: "forbidden" };
      }
      if (room.phase !== "lobby") {
        return { ok: false, error: "not_in_lobby" };
      }
      const seat = room.seats.find((candidate) => candidate.id === playerId);
      if (!seat) {
        return { ok: false, error: "seat_not_found" };
      }
      room.seats = room.seats.filter((candidate) => candidate !== seat);
      syncTeamCount(room);
      room.version += 1;
      logAudit("seat.removed", room.code, { playerId });
      return { ok: true, removedSocketId: seat.socketId };
    },

    resetRoom(roomCode, hostToken, settings) {
      const room = findRoom(roomCode);
      if (!room) {
        return { ok: false, error: "not_found" };
      }
      if (!tokenMatchesHash(hostToken, room.hostTokenHash)) {
        return { ok: false, error: "forbidden" };
      }
      if (room.phase !== "started") {
        return { ok: false, error: "not_started" };
      }
      const set = questionSets.get(settings.setId);
      if (!set) {
        return { ok: false, error: "unknown_question_set" };
      }
      if (settings.rounds > set.questions.length) {
        return { ok: false, error: "too_many_rounds" };
      }
      room.settings = { ...settings };
      room.phase = "lobby";
      room.version += 1;
      logAudit("game.reset", room.code, {
        players: String(room.seats.length),
        setId: settings.setId,
        rounds: String(settings.rounds),
      });
      return { ok: true };
    },

    detachSocket(socketId) {
      const affected = new Set<string>();
      for (const room of rooms.values()) {
        if (room.hostSocketId === socketId) {
          room.hostSocketId = null;
          room.hostLastSeenAt = now();
          affected.add(room.code);
        }
      }
      const found = findSeatBySocket(socketId);
      if (found) {
        found.seat.socketId = null;
        found.seat.disconnectedAt = now();
        found.room.version += 1;
        affected.add(found.room.code);
      }
      return [...affected];
    },

    snapshot(roomCode) {
      const room = findRoom(roomCode);
      return room ? toState(room) : null;
    },

    sweep() {
      const closed: RoomState[] = [];
      const changed: string[] = [];
      for (const room of [...rooms.values()]) {
        if (room.phase === "lobby") {
          const expired = room.seats.filter(
            (seat) =>
              seat.socketId === null &&
              seat.disconnectedAt !== null &&
              now() - seat.disconnectedAt > graceMs,
          );
          if (expired.length > 0) {
            room.seats = room.seats.filter((seat) => !expired.includes(seat));
            syncTeamCount(room);
            room.version += 1;
            changed.push(room.code);
          }
        }

        const connected = room.seats.some((seat) => seat.socketId !== null);
        if (connected) {
          room.emptySince = null;
        } else if (room.emptySince === null) {
          room.emptySince = now();
        }

        const noHostTooLong =
          room.phase === "lobby" &&
          room.hostSocketId === null &&
          now() - room.hostLastSeenAt >= rules.lobbyNoHostMinutes * MINUTE_MS;
        const noPlayersTooLong =
          room.emptySince !== null &&
          now() - room.emptySince >=
            (room.phase === "lobby" ? rules.lobbyNoPlayersMinutes : rules.emptyRoomCloseMinutes) *
              MINUTE_MS;

        if (noHostTooLong || noPlayersTooLong) {
          rooms.delete(room.code);
          const reason = noHostTooLong ? "no_host" : "no_players";
          logAudit("room.closed", room.code, { reason });
          closed.push(toState(room, "closed"));
        }
      }
      return { closed, changed };
    },

    gameSetup(roomCode) {
      const room = findRoom(roomCode);
      const set = room ? questionSets.get(room.settings.setId) : undefined;
      if (!room || !set) {
        return null;
      }
      return {
        gameId: room.id,
        setId: room.settings.setId,
        rounds: room.settings.rounds,
        timeLimitSeconds: room.settings.timeLimitSeconds,
        set,
        teams: config.teams.teams.slice(0, room.teamCount).map((team) => ({
          id: team.id,
          name: team.name,
          color: team.color,
          emblem: team.emblem,
        })),
        players: room.seats.map((seat) => ({
          id: seat.id,
          teamId: seat.teamId,
          displayName: seat.displayName,
          joinedAt: seat.joinedAt,
        })),
      };
    },

    connectedPlayerIds(roomCode) {
      const room = findRoom(roomCode);
      const connected = new Set<string>();
      for (const seat of room?.seats ?? []) {
        if (seat.socketId !== null) {
          connected.add(seat.id);
        }
      }
      return connected;
    },

    socketIdForPlayer(roomCode, playerId) {
      const seat = findRoom(roomCode)?.seats.find((candidate) => candidate.id === playerId);
      return seat?.socketId ?? null;
    },

    auditLog() {
      return audit;
    },
  };
}
