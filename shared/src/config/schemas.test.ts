import { describe, expect, it } from "vitest";
import {
  questionSetSchema,
  bonusesConfigSchema,
  effectsConfigSchema,
  gameConfigSchema,
  teamsConfigSchema,
} from "./schemas";

describe("teamsConfigSchema", () => {
  it("accepts a valid two-team list", () => {
    const result = teamsConfigSchema.safeParse({
      teams: [
        { id: 1, name: "Red", color: "#e03131", emblem: "rocket" },
        { id: 2, name: "Blue", color: "#1971c2", emblem: "bolt" },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("rejects a color that is not a hex value", () => {
    const result = teamsConfigSchema.safeParse({
      teams: [
        { id: 1, name: "Red", color: "red", emblem: "rocket" },
        { id: 2, name: "Blue", color: "#1971c2", emblem: "bolt" },
      ],
    });
    expect(result.success).toBe(false);
  });
});

describe("bonusesConfigSchema", () => {
  it("rejects a random bonus without a probability", () => {
    const result = bonusesConfigSchema.safeParse({
      bonuses: [{ key: "lucky-draw", title: "Lucky Draw", type: "random", points: 200 }],
    });
    expect(result.success).toBe(false);
  });
});

describe("effectsConfigSchema", () => {
  const level = { particlesPerBurst: 10, particleCap: 20, ambientLoops: false };
  const valid = {
    durationsMs: { fast: 150, base: 300, slow: 600 },
    springs: { gentle: { stiffness: 120, damping: 14 } },
    defaultLevel: { player: "medium", projector: "high" },
    levels: {
      high: level,
      medium: level,
      low: level,
      reduced: { ...level, particlesPerBurst: 0, particleCap: 0 },
    },
  };

  it("accepts a valid effects config", () => {
    expect(effectsConfigSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects a particle cap smaller than one burst", () => {
    const result = effectsConfigSchema.safeParse({
      ...valid,
      levels: {
        ...valid.levels,
        low: { particlesPerBurst: 50, particleCap: 10, ambientLoops: false },
      },
    });
    expect(result.success).toBe(false);
  });
});

describe("gameConfigSchema rooms", () => {
  const validGame = {
    questions: {
      defaultTimeLimitSeconds: 20,
      revealSeconds: 8,
      readySeconds: 3,
      teamRevealSeconds: 3,
      typeMsPerCharacter: 35,
      basePoints: 100,
      speedBonusCap: 50,
    },
    teamTiers: [{ maxPlayers: 40, teams: 2 }],
    streaks: { maxMultiplier: 3, steps: [{ correctInRow: 3, multiplier: 1.5 }] },
    bonuses: { checkpointIntervalRounds: 5 },
    rooms: {
      maxPlayersPerRoom: 200,
      roomCodeLength: 6,
      reconnectGraceSeconds: 120,
      lobbyNoHostMinutes: 5,
      lobbyNoPlayersMinutes: 5,
      emptyRoomCloseMinutes: 2,
    },
    limits: {
      maxActiveRooms: 50,
      maxSocketsTotal: 2000,
      maxRoomCreatesPerIpPerHour: 10,
      wrongCodeAttemptsPerTenMinutes: 30,
    },
    retention: { playerResultsDays: 90 },
  };

  it("accepts six-character room codes", () => {
    expect(gameConfigSchema.safeParse(validGame).success).toBe(true);
  });

  it("rejects any room code length other than six", () => {
    const result = gameConfigSchema.safeParse({
      ...validGame,
      rooms: { ...validGame.rooms, roomCodeLength: 4 },
    });
    expect(result.success).toBe(false);
  });
});

describe("questionSetSchema", () => {
  const trueFalse = { id: "q01", type: "true_false", text: "Water is wet.", correctAnswer: "True" };
  const choice = {
    id: "q02",
    type: "multiple_choice",
    text: "Pick one.",
    options: ["A", "B"],
    correctAnswer: "A",
  };

  it("accepts a valid mixed set", () => {
    const result = questionSetSchema.safeParse({ title: "Mixed", questions: [trueFalse, choice] });
    expect(result.success).toBe(true);
  });

  it("rejects a correct answer that is not one of the options", () => {
    const result = questionSetSchema.safeParse({
      title: "Bad",
      questions: [{ ...choice, correctAnswer: "C" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects duplicate question ids within a set", () => {
    const result = questionSetSchema.safeParse({
      title: "Dupes",
      questions: [trueFalse, { ...trueFalse }],
    });
    expect(result.success).toBe(false);
  });

  it("gives numeric questions a tolerance of zero by default", () => {
    const result = questionSetSchema.parse({
      title: "Numbers",
      questions: [{ id: "q03", type: "numeric", text: "Count", correctAnswer: 206 }],
    });
    expect(result.questions[0]).toMatchObject({ tolerance: 0 });
  });
});
