import { describe, expect, it } from "vitest";
import {
  comebackWinners,
  fastestFingersWinners,
  mostConfidentlyIncorrectWinners,
  teamStreakQualifiers,
  type AnswerRecord,
} from "./bonusRules";
import { rankStandings } from "./standings";

const record = (overrides: Partial<AnswerRecord>): AnswerRecord => ({
  playerId: "p",
  teamId: 1,
  answered: true,
  correct: true,
  elapsedMs: 1000,
  timeLimitMs: 10_000,
  ...overrides,
});

describe("fastestFingersWinners", () => {
  it("picks the team with the lowest average answer time, ignoring unanswered players", () => {
    const winners = fastestFingersWinners([
      record({ teamId: 1, elapsedMs: 2000 }),
      record({ teamId: 2, elapsedMs: 1000 }),
      record({ teamId: 2, elapsedMs: 2000 }),
      record({ teamId: 3, answered: false }),
    ]);
    expect(winners).toEqual([2]);
  });

  it("gives every tied team the award", () => {
    const winners = fastestFingersWinners([
      record({ teamId: 1, elapsedMs: 1000 }),
      record({ teamId: 2, elapsedMs: 1000 }),
    ]);
    expect(winners.sort()).toEqual([1, 2]);
  });
});

describe("mostConfidentlyIncorrectWinners", () => {
  it("counts wrong answers inside the first third of the timer", () => {
    const winners = mostConfidentlyIncorrectWinners(
      [
        record({ teamId: 1, correct: false, elapsedMs: 2000 }),
        record({ teamId: 1, correct: false, elapsedMs: 3000 }),
        record({ teamId: 2, correct: false, elapsedMs: 4000 }),
      ],
      1 / 3,
    );
    expect(winners).toEqual([1]);
  });

  it("nobody wins when no wrong answer is confident", () => {
    expect(
      mostConfidentlyIncorrectWinners(
        [record({ teamId: 1, correct: false, elapsedMs: 9000 })],
        1 / 3,
      ),
    ).toEqual([]);
  });
});

describe("comebackWinners", () => {
  it("awards the last-place team, and nobody when every team is level", () => {
    expect(
      comebackWinners([
        { teamId: 1, total: 300 },
        { teamId: 2, total: 100 },
      ]),
    ).toEqual([2]);
    expect(
      comebackWinners([
        { teamId: 1, total: 100 },
        { teamId: 2, total: 100 },
      ]),
    ).toEqual([]);
  });
});

describe("teamStreakQualifiers", () => {
  it("returns teams where every member answered correctly", () => {
    expect(
      teamStreakQualifiers([
        record({ teamId: 1 }),
        record({ teamId: 1 }),
        record({ teamId: 2 }),
        record({ teamId: 2, correct: false }),
      ]),
    ).toEqual([1]);
  });
});

describe("rankStandings", () => {
  it("shares a rank between equal totals", () => {
    const ranked = rankStandings([
      { teamId: 1, name: "A", color: "team-1", emblem: "emblem-1", total: 300 },
      { teamId: 2, name: "B", color: "team-2", emblem: "emblem-2", total: 200 },
      { teamId: 3, name: "C", color: "team-3", emblem: "emblem-3", total: 200 },
    ]);
    expect(ranked.map((row) => [row.teamId, row.rank])).toEqual([
      [1, 1],
      [2, 2],
      [3, 2],
    ]);
  });
});
