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

describe("GET /question-sets", () => {
  it("lists the loaded sets without any answers", async () => {
    const server = buildServer(env, loadConfig());
    const response = await request(server.httpServer).get("/question-sets");
    expect(response.status).toBe(200);
    expect(response.body[0]).toMatchObject({ id: "sample-question-set", questionCount: 13 });
    expect(JSON.stringify(response.body)).not.toMatch(/correctAnswer/);
  });
});
