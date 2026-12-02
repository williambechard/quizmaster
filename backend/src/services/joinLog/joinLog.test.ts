import { describe, expect, it } from "vitest";
import { hashClientIp } from "../../security/hashClientIp";
import { createJoinLog, type JoinLogRow } from "./joinLog";

const key = "a-test-key-that-is-at-least-32-characters-long";
const fixedNow = new Date("2026-12-01T19:30:00.000Z");

function setup() {
  const rows: JoinLogRow[] = [];
  const log = createJoinLog({
    sink: { write: (row) => rows.push(row) },
    now: () => fixedNow,
    hashIp: (ip) => hashClientIp(ip, key),
  });
  return { rows, log };
}

describe("createJoinLog", () => {
  it("stamps each attempt with the server time from the injected clock", () => {
    const { rows, log } = setup();
    log.record({
      roomId: "room-1",
      outcome: "accepted",
      displayName: "Ada",
      clientIp: "203.0.113.7",
    });
    expect(rows[0]?.attemptedAt).toBe("2026-12-01T19:30:00.000Z");
  });

  it("stores only the keyed hash of the client address, never the address", () => {
    const { rows, log } = setup();
    log.record({
      roomId: "room-1",
      outcome: "accepted",
      displayName: "Ada",
      clientIp: "203.0.113.7",
    });
    const row = rows[0];
    expect(row?.ipHash).toBe(hashClientIp("203.0.113.7", key));
    expect(JSON.stringify(rows)).not.toContain("203.0.113.7");
  });

  it("stores no room and no name for a wrong code", () => {
    const { rows, log } = setup();
    log.record({
      roomId: "room-1",
      outcome: "wrong_code",
      displayName: "Eve",
      clientIp: "198.51.100.2",
    });
    expect(rows[0]?.roomId).toBeNull();
    expect(rows[0]?.displayName).toBeNull();
    expect(rows[0]?.outcome).toBe("wrong_code");
  });

  it("keeps the room and name for a late join so the host can investigate it", () => {
    const { rows, log } = setup();
    log.record({
      roomId: "room-1",
      outcome: "room_started",
      displayName: "Mallory",
      clientIp: "198.51.100.9",
    });
    expect(rows[0]).toMatchObject({
      roomId: "room-1",
      outcome: "room_started",
      displayName: "Mallory",
    });
  });
});
