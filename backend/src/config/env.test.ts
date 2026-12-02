import { describe, expect, it } from "vitest";
import { loadEnv } from "./env";

const validSource = {
  CORS_ORIGINS: "https://quiz-player.example.com, https://quiz-dashboard.example.com",
  SUPABASE_URL: "https://project.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "service-key-for-tests",
  JOIN_LOG_HASH_KEY: "a-test-key-that-is-at-least-32-characters-long",
};

describe("loadEnv", () => {
  it("applies defaults and splits CORS origins", () => {
    const env = loadEnv(validSource);
    expect(env.PORT).toBe(8080);
    expect(env.ROOM_CREATION_ENABLED).toBe(true);
    expect(env.corsOrigins).toEqual([
      "https://quiz-player.example.com",
      "https://quiz-dashboard.example.com",
    ]);
  });

  it("reads ROOM_CREATION_ENABLED as a boolean", () => {
    expect(loadEnv({ ...validSource, ROOM_CREATION_ENABLED: "false" }).ROOM_CREATION_ENABLED).toBe(
      false,
    );
  });

  it("names a missing required variable", () => {
    expect(() => loadEnv({ ...validSource, SUPABASE_URL: undefined })).toThrow(/SUPABASE_URL/);
  });

  it("requires JOIN_LOG_HASH_KEY and names it when it is missing", () => {
    expect(() => loadEnv({ ...validSource, JOIN_LOG_HASH_KEY: undefined })).toThrow(
      /JOIN_LOG_HASH_KEY/,
    );
  });

  it("rejects a short JOIN_LOG_HASH_KEY without echoing it", () => {
    const shortKey = "too-short-key";
    try {
      loadEnv({ ...validSource, JOIN_LOG_HASH_KEY: shortKey });
      expect.fail("loadEnv should have thrown");
    } catch (error) {
      expect((error as Error).message).toContain("JOIN_LOG_HASH_KEY");
      expect((error as Error).message).not.toContain(shortKey);
    }
  });

  it("never echoes a secret value in the error message", () => {
    const leakedValue = "super-secret-value-do-not-log";
    try {
      loadEnv({ ...validSource, SUPABASE_URL: leakedValue });
      expect.fail("loadEnv should have thrown");
    } catch (error) {
      expect((error as Error).message).not.toContain(leakedValue);
      expect((error as Error).message).toContain("SUPABASE_URL");
    }
  });
});
