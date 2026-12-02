import { describe, expect, it } from "vitest";
import { ROOM_CODE_ALPHABET } from "@quiz/shared";
import { generateRoomCode } from "./roomCode";

describe("generateRoomCode", () => {
  it("uses six characters from the no-look-alike alphabet", () => {
    const code = generateRoomCode(6, () => false);
    expect(code).toHaveLength(6);
    for (const character of code) {
      expect(ROOM_CODE_ALPHABET).toContain(character);
    }
  });

  it("never uses 0, O, 1, I, or L", () => {
    expect(ROOM_CODE_ALPHABET).not.toMatch(/[01OIL]/);
  });

  it("skips codes that are already taken", () => {
    const taken = new Set<string>();
    const first = generateRoomCode(6, () => false);
    taken.add(first);
    const second = generateRoomCode(6, (code) => taken.has(code));
    expect(second).not.toBe(first);
  });
});
