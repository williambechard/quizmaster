// A full two-round game over real HTTP and Socket.IO. Checks the event flow, the host
// controls, and that no correct answer leaves the server before its reveal.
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
/** Every event any client received, in order, for the leak check. */
const received: { name: string; payload: unknown }[] = [];

function openSocket(auth?: Record<string, unknown>): Promise<ClientSocket> {
  return new Promise((resolve, reject) => {
    const socket = connect(baseUrl, { auth, transports: ["websocket"], forceNew: true });
    clients.push(socket);
    for (const name of [
      "round:started",
      "round:revealed",
      "bonus:announced",
      "game:ended",
      "player:result",
    ]) {
      socket.on(name, (payload: unknown) => received.push({ name, payload }));
    }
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

/**
 * Resolves with the first recorded event that matches. Events can arrive before an ack is
 * handled, so the test checks what has already been recorded before it waits.
 */
function waitForEvent(
  name: string,
  predicate: (payload: unknown) => boolean = () => true,
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const deadline = Date.now() + 3000;
    const poll = () => {
      const match = received.find((event) => event.name === name && predicate(event.payload));
      if (match) {
        resolve(match.payload);
      } else if (Date.now() > deadline) {
        reject(new Error(`timed out waiting for ${name}`));
      } else {
        setTimeout(poll, 20);
      }
    };
    poll();
  });
}
beforeAll(async () => {
  const config = loadConfig();
  quiz = buildServer(env, {
    ...config,
    game: {
      ...config.game,
      questions: {
        ...config.game.questions,
        readySeconds: 0,
        teamRevealSeconds: 0,
        typeMsPerCharacter: 0,
      },
    },
  });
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

describe("a two-round game", () => {
  it("plays two rounds, keeps answers hidden until the reveal, and ends on host command", async () => {
    const response = await fetch(`${baseUrl}/rooms`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ rounds: 2, timeLimitSeconds: 20 }),
    });
    expect(response.status).toBe(201);
    const room = (await response.json()) as { roomCode: string; hostToken: string };

    const host = await openSocket({
      role: "host",
      roomCode: room.roomCode,
      hostToken: room.hostToken,
    });
    const ada = await openSocket();
    const grace = await openSocket();
    const adaJoin = await ask<{ ok: boolean; playerToken: string }>(ada, "room:join", {
      roomCode: room.roomCode,
      displayName: "Ada",
    });
    await ask(grace, "room:join", { roomCode: room.roomCode, displayName: "Grace" });
    expect(adaJoin.ok).toBe(true);

    expect(await ask(host, "room:start", { roomCode: room.roomCode })).toEqual({ ok: true });

    const firstRound = (await waitForEvent("round:started")) as {
      roundNumber: number;
      kind: string;
      options: string[] | null;
    };
    expect(firstRound).toMatchObject({ roundNumber: 1 });
    expect(firstRound.kind).toBeDefined();

    // The first question is random (plan 007), so answer in a form that fits its type.
    const answer =
      firstRound.kind === "true_false"
        ? "True"
        : firstRound.kind === "multiple_choice"
          ? (firstRound.options?.[0] ?? "")
          : 10;
    expect(
      await ask(ada, "answer:submit", { roomCode: room.roomCode, roundNumber: 1, answer }),
    ).toEqual({
      ok: true,
    });
    expect(
      await ask(grace, "answer:submit", {
        roomCode: room.roomCode,
        roundNumber: 1,
        answer,
      }),
    ).toEqual({
      ok: true,
    });
    expect(
      await ask(ada, "answer:submit", { roomCode: room.roomCode, roundNumber: 1, answer }),
    ).toEqual({
      ok: false,
      error: "already_answered",
    });

    const reveal1 = (await waitForEvent(
      "round:revealed",
      (payload) => (payload as { roundNumber: number }).roundNumber === 1,
    )) as {
      correctAnswer: string;
    };
    expect(reveal1.correctAnswer).toBeDefined();

    expect(await ask(host, "host:next", { roomCode: room.roomCode })).toEqual({ ok: true });
    await waitForEvent(
      "round:started",
      (payload) => (payload as { roundNumber: number }).roundNumber === 2,
    );

    expect(await ask(host, "host:next", { roomCode: room.roomCode })).toEqual({ ok: true });
    const reveal2 = (await waitForEvent(
      "round:revealed",
      (payload) => (payload as { roundNumber: number }).roundNumber === 2,
    )) as {
      checkpoint: boolean;
    };
    expect(reveal2.checkpoint).toBe(true);

    expect(await ask(host, "host:end", { roomCode: room.roomCode })).toEqual({ ok: true });
    const ended = (await waitForEvent("game:ended")) as { standings: { rank: number }[] };
    expect(ended.standings.length).toBeGreaterThan(0);

    // Correct answers must only appear in reveals.
    const startedEvents = received.filter((event) => event.name === "round:started");
    expect(startedEvents.length).toBeGreaterThan(0);
    for (const event of startedEvents) {
      expect(JSON.stringify(event.payload)).not.toMatch(/correctAnswer/);
    }
    expect(received.some((event) => event.name === "player:result")).toBe(true);
  });

  it("refuses host commands from a player socket", async () => {
    const response = await fetch(`${baseUrl}/rooms`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ rounds: 1, timeLimitSeconds: 20 }),
    });
    const room = (await response.json()) as { roomCode: string; hostToken: string };
    await openSocket({ role: "host", roomCode: room.roomCode, hostToken: room.hostToken });
    const player = await openSocket();
    await ask(player, "room:join", { roomCode: room.roomCode, displayName: "Ada" });
    await ask(player, "room:start", { roomCode: room.roomCode });
    expect(await ask(player, "host:end", { roomCode: room.roomCode })).toEqual({
      ok: false,
      error: "forbidden",
    });
  });
});
