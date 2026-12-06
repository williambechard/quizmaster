import { describe, expect, it } from "vitest";
import type { QuestionSet } from "@quiz/shared";
import { loadConfig } from "../../config/loadConfig";
import { createGameSession, type GameOutput, type GameRecord } from "./gameSession";

const config = loadConfig();

const set: QuestionSet = {
  title: "Test",
  questions: [
    { id: "q1", type: "true_false", text: "First", correctAnswer: "True" },
    { id: "q2", type: "multiple_choice", text: "Second", options: ["A", "B"], correctAnswer: "B" },
    { id: "q3", type: "numeric", text: "Third", correctAnswer: 10, tolerance: 0 },
  ],
};

const joinedAt = "2026-12-02T10:00:00.000Z";
const players = [
  { id: "p1", teamId: 1, displayName: "Ada", joinedAt },
  { id: "p2", teamId: 1, displayName: "Grace", joinedAt },
  { id: "p3", teamId: 2, displayName: "Linus", joinedAt },
];
const teams = [
  { id: 1, name: "Red", color: "team-1", emblem: "emblem-1" },
  { id: 2, name: "Blue", color: "team-2", emblem: "emblem-2" },
];

interface Sent {
  name: string;
  payload: unknown;
  playerId?: string;
}

function setup(options: { rounds?: number; timeLimitSeconds?: number; rng?: () => number } = {}) {
  let clock = 1_000_000;
  const sent: Sent[] = [];
  const records: GameRecord[] = [];
  const output: GameOutput = {
    broadcast: (name, payload) => sent.push({ name, payload }),
    toPlayer: (playerId, name, payload) => sent.push({ name, payload, playerId }),
  };
  const session = createGameSession({
    gameId: "game-1",
    roomCode: "ABCDEF",
    set,
    rounds: options.rounds ?? 3,
    timeLimitSeconds: options.timeLimitSeconds ?? 20,
    teams,
    players,
    game: {
      ...config.game,
      questions: { ...config.game.questions, readySeconds: 0, typeMsPerCharacter: 0 },
    },
    bonuses: config.bonuses,
    rng: options.rng ?? (() => 0.999),
    now: () => clock,
    output,
    results: { write: (record) => records.push(record) },
    connectedPlayerIds: () => new Set(players.map((player) => player.id)),
  });
  return {
    session,
    sent,
    records,
    advance: (ms: number) => {
      clock += ms;
    },
    named: (name: string) => sent.filter((event) => event.name === name),
  };
}

describe("game session", () => {
  it("draws the questions in random order, so two games from one set can differ", () => {
    const original = setup();
    original.session.start();
    const firstInOrder = original.named("round:started")[0]?.payload as { text: string };
    expect(firstInOrder.text).toBe("First");

    const shuffled = setup({ rng: () => 0 });
    shuffled.session.start();
    const firstShuffled = shuffled.named("round:started")[0]?.payload as { text: string };
    expect(firstShuffled.text).not.toBe("First");
  });

  it("never sends the correct answer before the reveal", () => {
    const game = setup();
    game.session.start();
    const started = game.named("round:started");
    expect(started).toHaveLength(1);
    expect(JSON.stringify(game.sent)).not.toMatch(/correctAnswer/);
    expect(started[0]?.payload).toMatchObject({
      roundNumber: 1,
      totalRounds: 3,
      kind: "true_false",
    });
  });

  it("reveals as soon as every connected player has answered", () => {
    const game = setup();
    game.session.start();
    game.session.submit("p1", 1, "True");
    game.session.submit("p2", 1, "False");
    game.session.submit("p3", 1, "True");
    game.session.tick();

    const revealed = game.named("round:revealed");
    expect(revealed).toHaveLength(1);
    expect(revealed[0]?.payload).toMatchObject({ roundNumber: 1, correctAnswer: "True" });
    // Team 1: p1 correct at time zero (100 base + 50 speed bonus), p2 wrong. Team 2: p3 the same.
    const teamRows = (revealed[0]?.payload as { teams: { teamId: number; total: number }[] }).teams;
    expect(teamRows.find((row) => row.teamId === 1)?.total).toBe(150);
    expect(teamRows.find((row) => row.teamId === 2)?.total).toBe(150);
  });

  it("reveals when the timer runs out, with no answer counted as wrong", () => {
    const game = setup({ timeLimitSeconds: 10 });
    game.session.start();
    game.session.submit("p1", 1, "True");
    game.advance(10_000);
    game.session.tick();

    const results = game.named("player:result");
    expect(results).toHaveLength(3);
    expect(results.find((result) => result.playerId === "p2")?.payload).toMatchObject({
      answered: false,
      correct: false,
      points: 0,
    });
  });

  it("refuses wrong rounds, malformed answers, duplicates, and late answers", () => {
    const game = setup({ timeLimitSeconds: 10 });
    game.session.start();
    expect(game.session.submit("p1", 2, "True")).toEqual({ ok: false, error: "wrong_round" });
    expect(game.session.submit("p1", 1, "maybe")).toEqual({ ok: false, error: "invalid_answer" });
    expect(game.session.submit("nobody", 1, "True")).toEqual({ ok: false, error: "not_in_game" });
    expect(game.session.submit("p1", 1, "True")).toEqual({ ok: true });
    expect(game.session.submit("p1", 1, "False")).toEqual({ ok: false, error: "already_answered" });
    game.advance(10_000);
    expect(game.session.submit("p2", 1, "True")).toEqual({ ok: false, error: "round_closed" });
  });

  it("does not move the clock while paused, and reopens the round on resume", () => {
    const game = setup({ timeLimitSeconds: 10 });
    game.session.start();
    game.advance(6_000);
    game.session.pause();
    game.advance(60_000);
    game.session.resume();
    game.advance(3_000);
    game.session.tick();
    expect(game.named("round:revealed")).toHaveLength(0);
    game.advance(2_000);
    game.session.tick();
    expect(game.named("round:revealed")).toHaveLength(1);
  });

  it("runs a three-round game to the end and writes one result", () => {
    const game = setup({ rounds: 3 });
    game.session.start();
    for (const round of [1, 2, 3]) {
      game.session.submit("p1", round, round === 2 ? "B" : round === 3 ? 10 : "True");
      game.session.submit("p2", round, round === 2 ? "B" : round === 3 ? 10 : "True");
      game.session.submit("p3", round, round === 2 ? "A" : round === 3 ? 10 : "True");
      game.session.tick();
      game.advance(config.game.questions.revealSeconds * 1000);
      game.session.tick();
    }

    expect(game.session.isEnded()).toBe(true);
    expect(game.named("round:revealed")).toHaveLength(3);
    expect(game.named("game:ended")).toHaveLength(1);
    expect(game.records).toHaveLength(1);
    expect(game.records[0]?.standings.map((row) => row.teamId)).toEqual([1, 2]);
  });

  it("produces a checkpoint at the final round and marks the reveal", () => {
    const game = setup({ rounds: 3 });
    game.session.start();
    for (let index = 0; index < 3; index += 1) {
      game.session.advance();
      game.advance(config.game.questions.revealSeconds * 1000);
      game.session.tick();
    }
    const reveals = game
      .named("round:revealed")
      .map((event) => event.payload as { checkpoint: boolean });
    expect(reveals.map((reveal) => reveal.checkpoint)).toEqual([false, false, true]);
  });

  it("host end writes the result immediately", () => {
    const game = setup();
    game.session.start();
    game.session.end();
    expect(game.session.isEnded()).toBe(true);
    expect(game.records).toHaveLength(1);
  });
});
