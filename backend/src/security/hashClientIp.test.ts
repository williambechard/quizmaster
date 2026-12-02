import { describe, expect, it } from "vitest";
import { hashClientIp } from "./hashClientIp";

const key = "a-test-key-that-is-at-least-32-characters-long";

describe("hashClientIp", () => {
  it("returns the same hash for the same address and key", () => {
    expect(hashClientIp("203.0.113.7", key)).toBe(hashClientIp("203.0.113.7", key));
  });

  it("returns a different hash for a different key", () => {
    const otherKey = "another-test-key-that-is-also-long-enough";
    expect(hashClientIp("203.0.113.7", key)).not.toBe(hashClientIp("203.0.113.7", otherKey));
  });

  it("returns a 64-character hex digest that does not contain the address", () => {
    const hash = hashClientIp("203.0.113.7", key);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain("203.0.113.7");
  });
});
