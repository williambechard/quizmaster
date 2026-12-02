// Writes from the room flow reach the persistence store through the write queue.
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadEnv } from "../../src/config/env";
import { loadConfig } from "../../src/config/loadConfig";
import { createMemoryPersistence, type MemoryPersistence } from "../../src/data/persistence";
import { deterministicUuid } from "../../src/data/uuid";
import { createWriteQueue } from "../../src/services/persistence/writeQueue";
import { buildServer, type QuizServer } from "../../src/server";

const env = loadEnv({
  CORS_ORIGINS: "https://quiz-player.example.com",
  SUPABASE_URL: "https://project.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "service-key-for-tests",
  JOIN_LOG_HASH_KEY: "a-test-key-that-is-at-least-32-characters-long",
});

let quiz: QuizServer;
let store: MemoryPersistence;
let baseUrl = "";

beforeAll(async () => {
  store = createMemoryPersistence();
  quiz = buildServer(env, loadConfig(), {
    persistence: store,
    queue: createWriteQueue({ maxSize: 100, log: () => undefined }),
  });
  await new Promise<void>((resolve) => quiz.httpServer.listen(0, "127.0.0.1", resolve));
  const { port } = quiz.httpServer.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${port}`;
});

afterAll(async () => {
  quiz.realtime.dispose();
  await quiz.realtime.io.close();
});

describe("persistence through the room flow", () => {
  it("writes the game row before the join log rows that point at it", async () => {
    const response = await fetch(`${baseUrl}/rooms`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ rounds: 3, timeLimitSeconds: 20, setId: "sample-question-set" }),
    });
    expect(response.status).toBe(201);
    const room = (await response.json()) as { roomCode: string };

    const { io: connect } = await import("socket.io-client");
    const player = connect(baseUrl, { transports: ["websocket"], forceNew: true });
    await new Promise<void>((resolve) => player.once("connect", () => resolve()));
    await new Promise((resolve) =>
      player.emit("room:join", { roomCode: room.roomCode, displayName: "Ada" }, resolve),
    );
    player.disconnect();

    await quiz.queue.flush();
    expect(store.games).toHaveLength(1);
    const game = store.games[0];
    expect(game).toMatchObject({
      roomCode: room.roomCode,
      questionSetSlug: "sample-question-set",
      rounds: 3,
    });
    expect(
      store.joinLogs.some((row) => row.roomId === game?.id && row.outcome === "accepted"),
    ).toBe(true);
  });
});

describe("deterministicUuid", () => {
  it("returns the same UUID for the same seed, in UUID format", () => {
    const first = deterministicUuid("game-1:team:2");
    expect(first).toBe(deterministicUuid("game-1:team:2"));
    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(first).not.toBe(deterministicUuid("game-1:team:3"));
  });
});
