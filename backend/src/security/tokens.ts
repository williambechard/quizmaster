// Tokens for players and hosts (design/17_security.md, "Authentication and authorization").
// Tokens are 256 random bits. The server stores only the SHA-256 hash of each token.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

/** Compares a presented token with a stored hash in constant time. */
export function tokenMatchesHash(presentedToken: string, storedHash: string): boolean {
  const presented = Buffer.from(hashToken(presentedToken), "hex");
  const stored = Buffer.from(storedHash, "hex");
  return presented.length === stored.length && timingSafeEqual(presented, stored);
}
