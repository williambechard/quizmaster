import { describe, expect, it } from "vitest";
import { generateToken, hashToken, tokenMatchesHash } from "./tokens";

describe("generateToken", () => {
  it("produces 256 random bits in base64url", () => {
    const token = generateToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(generateToken()).not.toBe(token);
  });
});

describe("tokenMatchesHash", () => {
  it("accepts the token that produced the hash", () => {
    const token = generateToken();
    expect(tokenMatchesHash(token, hashToken(token))).toBe(true);
  });

  it("rejects a different token", () => {
    expect(tokenMatchesHash(generateToken(), hashToken(generateToken()))).toBe(false);
  });

  it("rejects a malformed stored hash without throwing", () => {
    expect(tokenMatchesHash(generateToken(), "not-a-hash")).toBe(false);
  });
});
