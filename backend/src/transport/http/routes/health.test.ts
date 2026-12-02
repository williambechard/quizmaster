import request from "supertest";
import { describe, expect, it } from "vitest";
import { loadEnv } from "../../../config/env";
import { loadConfig } from "../../../config/loadConfig";
import { buildServer } from "../../../server";

const env = loadEnv({
  CORS_ORIGINS: "https://quiz-player.example.com",
  SUPABASE_URL: "https://project.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "service-key-for-tests",
  JOIN_LOG_HASH_KEY: "a-test-key-that-is-at-least-32-characters-long",
});
const server = buildServer(env, loadConfig());
const app = server.httpServer;

describe("GET /health", () => {
  it("returns 200 with status ok", async () => {
    const response = await request(app).get("/health");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });

  it("hides the framework name", async () => {
    const response = await request(app).get("/health");
    expect(response.headers["x-powered-by"]).toBeUndefined();
  });

  it("sends security headers from helmet", async () => {
    const response = await request(app).get("/health");
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("allows an origin from the allowlist", async () => {
    const response = await request(app)
      .get("/health")
      .set("Origin", "https://quiz-player.example.com");
    expect(response.headers["access-control-allow-origin"]).toBe("https://quiz-player.example.com");
  });

  it("does not reflect an origin outside the allowlist", async () => {
    const response = await request(app).get("/health").set("Origin", "https://evil.example.com");
    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
