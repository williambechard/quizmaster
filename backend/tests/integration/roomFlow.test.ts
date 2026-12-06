// End-to-end room flow against a real HTTP and Socket.IO server on a random port.
import type { AddressInfo } from "node:net";
import { io as connect, type Socket as ClientSocket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadEnv } from "../../src/config/env";
import { loadConfig } from "../../src/config/loadConfig";
import { buildServer, type QuizServer } from "../../src/server";

const env = loadEnv({
  CORS_ORIGINS: "https://quiz-player.example.com",
  SUPABASE_URL: "https://project.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "service-key-for-tests",
  JOIN_LOG_HASH_KEY: "a-test-key-that-is-at-least-32-characters-long",
});

let quiz: QuizServer;
let baseUrl = "";
const clients: ClientSocket[] = [];

function openSocket(auth?: Record<string, unknown>): Promise<ClientSocket> {
  return new Promise((resolve, reject) => {
    const socket = connect(baseUrl, { auth, transports: ["websocket"], forceNew: true });
    clients.push(socket);
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", reject);
  });
}

function ask<T>(socket: ClientSocket, event: string, payload: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`no ack for ${event}`)), 3000);
    socket.emit(event, payload, (response: T) => {
      clearTimeout(timer);
      resolve(response);
    });
  });
}

async function createRoom(): Promise<{ roomCode: string; hostToken: string }> {
  const response = await fetch(`${baseUrl}/rooms`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ rounds: 5, timeLimitSeconds: 20 }),
  });
  expect(response.status).toBe(201);
  expect(response.headers.get("cache-control")).toBe("no-store");
  return (await response.json()) as { roomCode: string; hostToken: string };
}

beforeAll(async () => {
  quiz = buildServer(env, loadConfig());
  await new Promise<void>((resolve) => quiz.httpServer.listen(0, "127.0.0.1", resolve));
  const { port } = quiz.httpServer.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${port}`;
});

afterAll(async () => {
  for (const client of clients) {
    client.disconnect();
  }
  quiz.realtime.dispose();
  await quiz.realtime.io.close();
});

describe("room flow over HTTP and Socket.IO", () => {
  it("creates a room, lets players join, and locks the room when the host starts it", async () => {
    const room = await createRoom();
    const host = await openSocket({
      role: "host",
      roomCode: room.roomCode,
      hostToken: room.hostToken,
    });

    const joins = [];
    for (const name of ["Ada", "Grace", "Linus"]) {
      const player = await openSocket();
      const response = await ask<{ ok: boolean; teamId?: number; playerToken?: string }>(
        player,
        "room:join",
        { roomCode: room.roomCode, displayName: name },
      );
      expect(response.ok).toBe(true);
      joins.push(response);
    }

    const started = await ask<{ ok: boolean }>(host, "room:start", { roomCode: room.roomCode });
    expect(started).toEqual({ ok: true });

    const late = await openSocket();
    const refused = await ask<{ ok: boolean; error?: string }>(late, "room:join", {
      roomCode: room.roomCode,
      displayName: "Late",
    });
    expect(refused).toEqual({ ok: false, error: "join_refused" });
    expect(quiz.joinLogSink.rows.map((row) => row.outcome)).toEqual(
      expect.arrayContaining(["accepted", "room_started"]),
    );
  });

  it("refuses a player who tries to start the room", async () => {
    const room = await createRoom();
    await openSocket({ role: "host", roomCode: room.roomCode, hostToken: room.hostToken });
    const player = await openSocket();
    await ask(player, "room:join", { roomCode: room.roomCode, displayName: "Ada" });
    const response = await ask<{ ok: boolean; error?: string }>(player, "room:start", {
      roomCode: room.roomCode,
    });
    expect(response).toEqual({ ok: false, error: "forbidden" });
  });

  it("refuses a host connection with the wrong token", async () => {
    const room = await createRoom();
    await expect(
      openSocket({
        role: "host",
        roomCode: room.roomCode,
        hostToken: "not-the-real-host-token-but-long-enough-000",
      }),
    ).rejects.toThrow(/unauthorized/);
  });

  it("restores a dropped player with the same seat while the game is running", async () => {
    const room = await createRoom();
    const host = await openSocket({
      role: "host",
      roomCode: room.roomCode,
      hostToken: room.hostToken,
    });
    const player = await openSocket();
    const join = await ask<{ ok: boolean; playerToken: string; teamId: number }>(
      player,
      "room:join",
      {
        roomCode: room.roomCode,
        displayName: "Margaret",
      },
    );
    await ask(host, "room:start", { roomCode: room.roomCode });
    player.disconnect();

    const again = await openSocket();
    const resumed = await ask<{ ok: boolean; teamId?: number }>(again, "session:resume", {
      roomCode: room.roomCode,
      playerToken: join.playerToken,
    });
    expect(resumed.ok).toBe(true);
    expect(resumed.teamId).toBe(join.teamId);
  });

  it("does not restore a player in the lobby, so they start again from the code screen", async () => {
    const room = await createRoom();
    const player = await openSocket();
    const join = await ask<{ ok: boolean; playerToken: string }>(player, "room:join", {
      roomCode: room.roomCode,
      displayName: "Margaret",
    });
    player.disconnect();

    const again = await openSocket();
    const resumed = await ask<{ ok: boolean; error?: string }>(again, "session:resume", {
      roomCode: room.roomCode,
      playerToken: join.playerToken,
    });
    expect(resumed).toEqual({ ok: false, error: "resume_refused" });
  });

  it("survives an oversized payload without crashing the server", async () => {
    const room = await createRoom();
    const player = await openSocket();
    const oversized = "x".repeat(20 * 1024);
    player.emit("room:join", { roomCode: room.roomCode, displayName: oversized });
    await new Promise((resolve) => setTimeout(resolve, 200));
    const health = await fetch(`${baseUrl}/health`);
    expect(health.status).toBe(200);
  });
});
