import { describe, expect, it } from "vitest";
import { loadConfig } from "../../config/loadConfig";
import { hashClientIp } from "../../security/hashClientIp";
import { createJoinLog } from "../joinLog/joinLog";
import { createMemoryJoinLogSink } from "../joinLog/memorySink";
import { containsBlockedTerm, createRoomService, sanitizeDisplayName } from "./roomService";

const MINUTE = 60_000;

function setup() {
  let clock = 1_000_000;
  const sink = createMemoryJoinLogSink();
  const joinLog = createJoinLog({
    sink,
    now: () => new Date(clock),
    hashIp: (ip) => hashClientIp(ip, "a-test-key-that-is-at-least-32-characters-long"),
  });
  const service = createRoomService({
    config: loadConfig(),
    creationEnabled: true,
    joinLog,
    now: () => clock,
  });
  return {
    service,
    sink,
    advance: (ms: number) => {
      clock += ms;
    },
  };
}

function createRoom(service: ReturnType<typeof setup>["service"], ip = "203.0.113.1") {
  const result = service.createRoom({
    clientIp: ip,
    rounds: 10,
    timeLimitSeconds: 20,
    setId: "sample-question-set",
  });
  if (!result.ok) {
    throw new Error(`createRoom failed: ${result.error}`);
  }
  return result;
}

describe("room creation", () => {
  it("returns a six-character code and a host token", () => {
    const { service } = setup();
    const room = createRoom(service);
    expect(room.roomCode).toHaveLength(6);
    expect(room.hostToken.length).toBeGreaterThanOrEqual(32);
  });

  it("refuses creation when the kill switch is off", () => {
    const { service } = setup();
    const disabled = createRoomService({
      config: loadConfig(),
      creationEnabled: false,
      joinLog: createJoinLog({
        sink: createMemoryJoinLogSink(),
        now: () => new Date(0),
        hashIp: () => "h",
      }),
      now: () => 0,
    });
    expect(
      disabled.createRoom({
        clientIp: "1.1.1.1",
        rounds: 5,
        timeLimitSeconds: 20,
        setId: "sample-question-set",
      }),
    ).toEqual({
      ok: false,
      error: "room_creation_disabled",
    });
    expect(service.auditLog()).toHaveLength(0);
  });

  it("limits how many rooms one address can create per hour", () => {
    const { service } = setup();
    const limit = loadConfig().game.limits.maxRoomCreatesPerIpPerHour;
    for (let index = 0; index < limit; index += 1) {
      createRoom(service, "198.51.100.7");
    }
    expect(
      service.createRoom({
        clientIp: "198.51.100.7",
        rounds: 5,
        timeLimitSeconds: 20,
        setId: "sample-question-set",
      }),
    ).toEqual({
      ok: false,
      error: "rate_limited",
    });
  });
});

describe("joining", () => {
  it("assigns a team and returns a player token", () => {
    const { service } = setup();
    const room = createRoom(service);
    const join = service.joinRoom({
      clientIp: "10.0.0.1",
      roomCode: room.roomCode,
      displayName: "Ada",
    });
    expect(join.ok).toBe(true);
    if (join.ok) {
      expect(join.playerToken.length).toBeGreaterThanOrEqual(32);
      expect(join.teamId).toBeGreaterThanOrEqual(1);
    }
  });

  it("gives the same refusal for an unknown code and for a started room", () => {
    const { service } = setup();
    const room = createRoom(service);
    service.joinRoom({ clientIp: "10.0.0.1", roomCode: room.roomCode, displayName: "Ada" });
    expect(service.startRoom(room.roomCode, room.hostToken)).toEqual({ ok: true });

    const started = service.joinRoom({
      clientIp: "10.0.0.2",
      roomCode: room.roomCode,
      displayName: "Eve",
    });
    const unknown = service.joinRoom({
      clientIp: "10.0.0.2",
      roomCode: "ZZZZZZ",
      displayName: "Eve",
    });
    expect(started).toEqual({ ok: false, error: "join_refused" });
    expect(unknown).toEqual({ ok: false, error: "join_refused" });
  });

  it("logs a late join as room_started and a wrong code without the code", () => {
    const { service, sink } = setup();
    const room = createRoom(service);
    service.joinRoom({ clientIp: "10.0.0.1", roomCode: room.roomCode, displayName: "Ada" });
    service.startRoom(room.roomCode, room.hostToken);
    service.joinRoom({ clientIp: "10.0.0.9", roomCode: room.roomCode, displayName: "Late" });
    service.joinRoom({ clientIp: "10.0.0.9", roomCode: "ZZZZZZ", displayName: "Guess" });

    const outcomes = sink.rows.map((row) => row.outcome);
    expect(outcomes).toEqual(["accepted", "room_started", "wrong_code"]);
    const wrong = sink.rows[2];
    expect(wrong?.roomId).toBeNull();
    expect(JSON.stringify(sink.rows)).not.toContain("ZZZZZZ");
    expect(JSON.stringify(sink.rows)).not.toContain("10.0.0.9");
  });

  it("rejects blocked names and logs them", () => {
    const { service, sink } = setup();
    const room = createRoom(service);
    const result = service.joinRoom({
      clientIp: "10.0.0.1",
      roomCode: room.roomCode,
      displayName: "   ",
    });
    expect(result).toEqual({ ok: false, error: "name_rejected" });
    expect(sink.rows[0]?.outcome).toBe("name_rejected");
  });

  it("limits wrong-code attempts per address", () => {
    const { service } = setup();
    const limit = loadConfig().game.limits.wrongCodeAttemptsPerTenMinutes;
    for (let index = 0; index < limit; index += 1) {
      service.joinRoom({ clientIp: "10.9.9.9", roomCode: "ZZZZZZ", displayName: "Guess" });
    }
    expect(
      service.joinRoom({ clientIp: "10.9.9.9", roomCode: "ZZZZZZ", displayName: "Guess" }),
    ).toEqual({
      ok: false,
      error: "rate_limited",
    });
  });

  it("moves a new team in when the player count crosses a tier boundary", () => {
    const { service } = setup();
    const room = createRoom(service);
    for (let index = 0; index < 41; index += 1) {
      service.joinRoom({
        clientIp: `10.1.${index}.1`,
        roomCode: room.roomCode,
        displayName: `P${index}`,
      });
    }
    const state = service.snapshot(room.roomCode);
    expect(state?.teams).toHaveLength(4);
    const sizes = state?.teams.map((team) => team.memberCount) ?? [];
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
  });
});

describe("host controls", () => {
  it("refuses start without the host token", () => {
    const { service } = setup();
    const room = createRoom(service);
    service.joinRoom({ clientIp: "10.0.0.1", roomCode: room.roomCode, displayName: "Ada" });
    expect(service.startRoom(room.roomCode, "not-the-host-token-but-long-enough-0000")).toEqual({
      ok: false,
      error: "forbidden",
    });
  });

  it("refuses start with no players", () => {
    const { service } = setup();
    const room = createRoom(service);
    expect(service.startRoom(room.roomCode, room.hostToken)).toEqual({
      ok: false,
      error: "no_players",
    });
  });

  it("removes a seat and the removed player cannot resume", () => {
    const { service } = setup();
    const room = createRoom(service);
    const join = service.joinRoom({
      clientIp: "10.0.0.1",
      roomCode: room.roomCode,
      displayName: "Ada",
    });
    if (!join.ok) throw new Error("join failed");
    const removed = service.removeSeat(room.roomCode, room.hostToken, join.playerId);
    expect(removed.ok).toBe(true);
    expect(
      service.resumePlayer({ roomCode: room.roomCode, playerToken: join.playerToken }),
    ).toEqual({
      ok: false,
      error: "resume_refused",
    });
    expect(service.auditLog().some((entry) => entry.action === "seat.removed")).toBe(true);
  });
});

describe("resume and timeouts", () => {
  it("restores a dropped player within the grace period, on the same team", () => {
    const { service, advance } = setup();
    const room = createRoom(service);
    const join = service.joinRoom({
      clientIp: "10.0.0.1",
      roomCode: room.roomCode,
      displayName: "Ada",
    });
    if (!join.ok) throw new Error("join failed");
    service.attachPlayerSocket(room.roomCode, join.playerId, "socket-1");
    service.detachSocket("socket-1");
    advance(30_000);
    const resumed = service.resumePlayer({
      roomCode: room.roomCode,
      playerToken: join.playerToken,
    });
    expect(resumed).toEqual({
      ok: true,
      roomCode: room.roomCode,
      playerId: join.playerId,
      teamId: join.teamId,
    });
  });

  it("refuses resume after the grace period", () => {
    const { service, advance } = setup();
    const room = createRoom(service);
    const join = service.joinRoom({
      clientIp: "10.0.0.1",
      roomCode: room.roomCode,
      displayName: "Ada",
    });
    if (!join.ok) throw new Error("join failed");
    service.attachPlayerSocket(room.roomCode, join.playerId, "socket-1");
    service.detachSocket("socket-1");
    advance(10 * MINUTE);
    expect(
      service.resumePlayer({ roomCode: room.roomCode, playerToken: join.playerToken }),
    ).toEqual({
      ok: false,
      error: "resume_refused",
    });
  });

  it("closes a lobby with no host after the configured timeout", () => {
    const { service, advance } = setup();
    const room = createRoom(service);
    const limit = loadConfig().game.rooms.lobbyNoHostMinutes;
    advance(limit * MINUTE);
    const result = service.sweep();
    expect(result.closed.map((state) => state.phase)).toEqual(["closed"]);
    expect(service.snapshot(room.roomCode)).toBeNull();
  });

  it("keeps a lobby open while the host is connected", () => {
    const { service, advance } = setup();
    const room = createRoom(service);
    service.attachHostSocket(room.roomCode, room.hostToken, "host-socket");
    const join = service.joinRoom({
      clientIp: "10.0.0.1",
      roomCode: room.roomCode,
      displayName: "Ada",
    });
    if (!join.ok) throw new Error("join failed");
    service.attachPlayerSocket(room.roomCode, join.playerId, "player-socket");
    advance(60 * MINUTE);
    service.touchHost("host-socket");
    expect(service.sweep().closed).toHaveLength(0);
  });
});

describe("display name rules", () => {
  it("drops control characters and collapses spaces", () => {
    expect(sanitizeDisplayName("  Ada\u0007   Lovelace  ")).toBe("Ada Lovelace");
  });

  it("rejects names longer than 20 characters", () => {
    expect(sanitizeDisplayName("a".repeat(21))).toBeNull();
  });

  it("matches blocklist terms case-insensitively", () => {
    expect(containsBlockedTerm("Some BADWORD here", ["badword"])).toBe(true);
    expect(containsBlockedTerm("Clean name", ["badword"])).toBe(false);
  });
});
