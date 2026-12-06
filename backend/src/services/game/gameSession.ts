// One running game: rounds, answers, reveals, streaks, team bonuses, and the final standing
// (design/01_game_rules.md). Time comes from an injected clock and the server only moves
// forward when tick() is called, so every rule can be tested with a fake clock.
import type { GameResultRecord } from "../../data/persistence";
import type {
  BonusAnnouncement,
  BonusesConfig,
  GameConfig,
  GameEnded,
  PlayerResult,
  QuestionSet,
  RevealView,
  RoundView,
} from "@quiz/shared";
import {
  isWellFormed,
  isCorrect,
  scoreAnswer,
  type AnswerValue,
  type Question,
} from "../../engine/scoring/scoreAnswer";
import { multiplierFor, nextStreak } from "../../engine/scoring/streak";
import { shuffleQuestions } from "../../engine/questions/shuffleQuestions";
import {
  comebackWinners,
  fastestFingersWinners,
  mostConfidentlyIncorrectWinners,
  teamStreakQualifiers,
  type AnswerRecord,
} from "../../engine/bonuses/bonusRules";
import { rankStandings } from "../../engine/bonuses/standings";

export interface GameTeam {
  id: number;
  name: string;
  color: string;
  emblem: string;
}

export interface GamePlayer {
  id: string;
  teamId: number;
  displayName: string;
  joinedAt: string;
}

export interface GameOutput {
  /** Sent to every client in the room. */
  broadcast(name: string, payload: unknown): void;
  /** Sent to one player's socket. */
  toPlayer(playerId: string, name: string, payload: unknown): void;
}

export type GameRecord = GameResultRecord;

export interface ResultsWriter {
  write(record: GameResultRecord): void;
}

export interface GameSessionDeps {
  gameId: string;
  roomCode: string;
  set: QuestionSet;
  rounds: number;
  timeLimitSeconds: number;
  teams: GameTeam[];
  players: GamePlayer[];
  game: GameConfig;
  bonuses: BonusesConfig;
  rng: () => number;
  now: () => number;
  output: GameOutput;
  results: ResultsWriter;
  connectedPlayerIds: () => ReadonlySet<string>;
}

export type SubmitError =
  "wrong_round" | "not_in_game" | "round_closed" | "invalid_answer" | "already_answered";

export type SubmitResult = { ok: true } | { ok: false; error: SubmitError };

export interface GameSession {
  start(): void;
  submit(playerId: string, roundNumber: number, value: AnswerValue): SubmitResult;
  tick(): void;
  /** Host "next": reveals the current question, or moves on from a reveal. */
  advance(): void;
  skipReveal(): void;
  pause(): void;
  resume(): void;
  end(): void;
  isEnded(): boolean;
  /** Current team and player totals, for logging when a game starts. */
  totals(): {
    teams: { name: string; total: number }[];
    players: { name: string; points: number }[];
  };
}

interface Answer {
  value: AnswerValue;
  elapsedMs: number;
}

interface RoundRecord extends AnswerRecord {
  roundNumber: number;
}

export function createGameSession(deps: GameSessionDeps): GameSession {
  const { game, bonuses, output, rng, now } = deps;
  // A random subset in random order, so the same set gives different games (plan 007).
  const questions: Question[] = shuffleQuestions(deps.set.questions, rng).slice(0, deps.rounds);
  const totalRounds = questions.length;
  const teamById = new Map(deps.teams.map((team) => [team.id, team]));
  const playerTeam = new Map(deps.players.map((player) => [player.id, player.teamId]));

  let roundIndex = 0;
  let phase: "question" | "reveal" | "ended" = "question";
  let paused = false;
  let pausedAt = 0;
  let phaseEndsAt = 0;
  let roundStartedAt = 0;
  let questionShownAt = 0;
  let answers = new Map<string, Answer>();
  const history: RoundRecord[] = [];
  const teamTotals = new Map<number, number>(deps.teams.map((team) => [team.id, 0]));
  // Team bonus points awarded during the current reveal, so the reveal can show them separately.
  let bonusThisReveal = new Map<number, number>();
  const playerTotals = new Map<string, number>(deps.players.map((player) => [player.id, 0]));
  const streaks = new Map<string, number>();
  const correctCounts = new Map<string, number>();
  const bestStreaks = new Map<string, number>();
  const bonusLog: GameResultRecord["bonuses"] = [];
  let lastCheckpointRound = 0;

  function currentQuestion(): Question {
    const question = questions[roundIndex];
    if (!question) {
      throw new Error("no current question");
    }
    return question;
  }

  function limitMs(question: Question): number {
    return (question.timeLimitSeconds ?? deps.timeLimitSeconds) * 1000;
  }

  function basePointsFor(question: Question): number {
    return question.basePoints ?? game.questions.basePoints;
  }

  function teamScores(): {
    teamId: number;
    name: string;
    color: string;
    emblem: string;
    total: number;
  }[] {
    return deps.teams.map((team) => ({
      teamId: team.id,
      name: team.name,
      color: team.color,
      emblem: team.emblem,
      total: teamTotals.get(team.id) ?? 0,
    }));
  }

  function roundView(): RoundView {
    const question = currentQuestion();
    const options =
      question.type === "multiple_choice"
        ? question.options
        : question.type === "true_false"
          ? ["True", "False"]
          : null;
    return {
      roundNumber: roundIndex + 1,
      totalRounds,
      kind: question.type,
      text: question.text,
      options,
      timeLimitSeconds: limitMs(question) / 1000,
      deadlineMs: phaseEndsAt,
      serverNowMs: now(),
      answersOpenAtMs: roundStartedAt,
      questionShownAtMs: questionShownAt,
      paused,
    };
  }

  function startRound(): void {
    phase = "question";
    answers = new Map();
    // The lead-in runs only before the first question. Then the question types out, and answers
    // open once it is fully typed. The round's time limit runs from when answers open.
    const leadInMs = roundIndex === 0 ? game.questions.readySeconds * 1000 : 0;
    questionShownAt = now() + leadInMs;
    const typingMs = currentQuestion().text.length * game.questions.typeMsPerCharacter;
    roundStartedAt = questionShownAt + typingMs;
    phaseEndsAt = roundStartedAt + limitMs(currentQuestion());
    output.broadcast("round:started", roundView());
  }

  function awardBonus(key: string, teamId: number, roundNumber: number, correctCount = 0): void {
    const definition = bonuses.bonuses.find((bonus) => bonus.key === key);
    const team = teamById.get(teamId);
    if (!definition || !team) {
      return;
    }
    // Per-correct bonuses pay for each correct answer from the team this round (so 0 if none).
    // Other bonuses pay their flat amount.
    const amount =
      definition.pointsPerCorrect !== undefined
        ? definition.pointsPerCorrect * correctCount
        : (definition.points ?? 0);
    teamTotals.set(teamId, (teamTotals.get(teamId) ?? 0) + amount);
    bonusThisReveal.set(teamId, (bonusThisReveal.get(teamId) ?? 0) + amount);
    bonusLog.push({
      roundNumber,
      bonusKey: key,
      teamId,
      teamName: team.name,
      points: amount,
    });
    const announcement: BonusAnnouncement = {
      key,
      title: definition.title,
      teamId,
      teamName: team.name,
      points: amount,
      roundNumber,
    };
    output.broadcast("bonus:announced", announcement);
  }

  function correctAnswersFor(records: readonly AnswerRecord[], teamId: number): number {
    return records.filter((record) => record.teamId === teamId && record.answered && record.correct)
      .length;
  }

  function awardRandomBonuses(records: readonly AnswerRecord[], roundNumber: number): void {
    for (const bonus of bonuses.bonuses.filter((candidate) => candidate.type === "random")) {
      const probability = bonus.probability ?? 0;
      if (bonus.key === "team-streak") {
        for (const teamId of teamStreakQualifiers(records)) {
          if (rng() < probability) {
            awardBonus(bonus.key, teamId, roundNumber, correctAnswersFor(records, teamId));
          }
        }
      } else if (bonus.key === "lucky-draw" && deps.teams.length > 0 && rng() < probability) {
        const index = Math.floor(rng() * deps.teams.length);
        const picked = deps.teams[index];
        if (picked) {
          awardBonus(bonus.key, picked.id, roundNumber, correctAnswersFor(records, picked.id));
        }
      }
    }
  }

  function awardCheckpointBonuses(roundNumber: number): void {
    const window = history.filter((record) => record.roundNumber > lastCheckpointRound);
    // Only teams that answered in this window can win the comeback. A team that did not answer
    // cannot earn a bonus.
    const answeredTeams = new Set(
      window.filter((record) => record.answered).map((record) => record.teamId),
    );
    const comeback = comebackWinners(
      [...teamTotals.entries()]
        .filter(([teamId]) => answeredTeams.has(teamId))
        .map(([teamId, total]) => ({ teamId, total })),
    );
    const winners: Record<string, number[]> = {
      "fastest-fingers": fastestFingersWinners(window),
      "most-confidently-incorrect": mostConfidentlyIncorrectWinners(
        window,
        bonuses.bonuses.find((bonus) => bonus.key === "most-confidently-incorrect")
          ?.confidenceWindowFraction ?? 1 / 3,
      ),
      comeback,
    };
    for (const bonus of bonuses.bonuses.filter((candidate) => candidate.type === "checkpoint")) {
      for (const teamId of winners[bonus.key] ?? []) {
        awardBonus(bonus.key, teamId, roundNumber);
      }
    }
    lastCheckpointRound = roundNumber;
  }

  function reveal(): void {
    const question = currentQuestion();
    const roundNumber = roundIndex + 1;
    const limit = limitMs(question);
    const roundPoints = new Map<number, number>();
    bonusThisReveal = new Map<number, number>();
    const records: RoundRecord[] = [];
    const results: PlayerResult[] = [];

    for (const player of deps.players) {
      const answer = answers.get(player.id);
      const preStreak = streaks.get(player.id) ?? 0;
      const correctGuess = answer !== undefined && isCorrect(question, answer.value);
      const streak = nextStreak(preStreak, correctGuess);
      const multiplier = multiplierFor(streak, game.streaks.steps, game.streaks.maxMultiplier);
      streaks.set(player.id, streak);
      if (correctGuess) {
        correctCounts.set(player.id, (correctCounts.get(player.id) ?? 0) + 1);
      }
      bestStreaks.set(player.id, Math.max(bestStreaks.get(player.id) ?? 0, streak));

      const score = answer
        ? scoreAnswer({
            question,
            value: answer.value,
            elapsedMs: answer.elapsedMs,
            timeLimitMs: limit,
            basePoints: basePointsFor(question),
            speedBonusCap: game.questions.speedBonusCap,
            multiplier,
          })
        : { correct: false, speedBonus: 0, points: 0 };

      playerTotals.set(player.id, (playerTotals.get(player.id) ?? 0) + score.points);
      teamTotals.set(player.teamId, (teamTotals.get(player.teamId) ?? 0) + score.points);
      roundPoints.set(player.teamId, (roundPoints.get(player.teamId) ?? 0) + score.points);
      records.push({
        roundNumber,
        playerId: player.id,
        teamId: player.teamId,
        answered: answer !== undefined,
        correct: score.correct,
        elapsedMs: answer?.elapsedMs ?? limit,
        timeLimitMs: limit,
      });
      results.push({
        roundNumber,
        answered: answer !== undefined,
        correct: score.correct,
        points: score.points,
        streak,
        multiplier,
        previousMultiplier: multiplierFor(
          preStreak,
          game.streaks.steps,
          game.streaks.maxMultiplier,
        ),
        playerTotal: playerTotals.get(player.id) ?? 0,
      });
    }

    history.push(...records);
    awardRandomBonuses(records, roundNumber);

    const checkpoint =
      roundNumber % game.bonuses.checkpointIntervalRounds === 0 || roundNumber === totalRounds;
    if (checkpoint) {
      awardCheckpointBonuses(roundNumber);
    }

    const answerCounts = countAnswers(question);
    const view: RevealView = {
      roundNumber,
      totalRounds,
      correctAnswer: question.correctAnswer,
      answerCounts,
      teams: deps.teams.map((team) => ({
        teamId: team.id,
        name: team.name,
        color: team.color,
        emblem: team.emblem,
        // roundPoints is everything the team earned this round: answers plus bonuses.
        roundPoints: (roundPoints.get(team.id) ?? 0) + (bonusThisReveal.get(team.id) ?? 0),
        answerPoints: roundPoints.get(team.id) ?? 0,
        bonusPoints: bonusThisReveal.get(team.id) ?? 0,
        total: teamTotals.get(team.id) ?? 0,
      })),
      checkpoint,
      standings: checkpoint ? rankStandings(teamScores()) : null,
    };

    phase = "reveal";
    phaseEndsAt = now() + game.questions.revealSeconds * 1000;
    output.broadcast("round:revealed", view);
    deps.players.forEach((player, index) => {
      const result = results[index];
      if (result) {
        output.toPlayer(player.id, "player:result", result);
      }
    });
  }

  function countAnswers(question: Question): Record<string, number> {
    if (question.type === "numeric") {
      const correct = [...answers.values()].filter((answer) =>
        isCorrect(question, answer.value),
      ).length;
      return { correct, incorrect: answers.size - correct };
    }
    const options = question.type === "true_false" ? ["True", "False"] : question.options;
    const counts: Record<string, number> = {};
    for (const option of options) {
      counts[option] = 0;
    }
    for (const answer of answers.values()) {
      const key = String(answer.value);
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return counts;
  }

  function allConnectedAnswered(): boolean {
    const connected = deps.connectedPlayerIds();
    if (connected.size === 0) {
      return false;
    }
    return [...connected].every((playerId) => answers.has(playerId));
  }

  function nextRound(): void {
    if (roundIndex + 1 < totalRounds) {
      roundIndex += 1;
      startRound();
    } else {
      endGame();
    }
  }

  function endGame(reason: "host_ended" | "completed" = "completed"): void {
    if (phase === "ended") {
      return;
    }
    if (history.some((record) => record.roundNumber > lastCheckpointRound)) {
      awardCheckpointBonuses(roundIndex + 1);
    }
    phase = "ended";
    const standings = rankStandings(teamScores());
    const teamPlace = new Map(standings.map((row) => [row.teamId, row.rank]));
    const players = deps.players
      .map((player) => ({
        displayName: player.displayName,
        teamId: player.teamId,
        total: playerTotals.get(player.id) ?? 0,
      }))
      .sort(
        (a, b) =>
          b.total - a.total ||
          (teamPlace.get(a.teamId) ?? Infinity) - (teamPlace.get(b.teamId) ?? Infinity) ||
          a.displayName.localeCompare(b.displayName),
      );
    const ended: GameEnded = { roomCode: deps.roomCode, standings, players, reason };
    output.broadcast("game:ended", ended);
    deps.results.write({
      gameId: deps.gameId,
      endedAt: new Date(now()).toISOString(),
      standings,
      teams: deps.teams.map((team) => ({ teamId: team.id, name: team.name })),
      players: deps.players.map((player) => ({
        playerId: player.id,
        teamId: player.teamId,
        displayName: player.displayName,
        points: playerTotals.get(player.id) ?? 0,
        bestStreak: bestStreaks.get(player.id) ?? 0,
        correctCount: correctCounts.get(player.id) ?? 0,
        joinedAt: player.joinedAt,
      })),
      bonuses: bonusLog,
    });
  }

  return {
    start() {
      roundIndex = 0;
      startRound();
    },

    submit(playerId, roundNumber, value) {
      if (phase !== "question") {
        return { ok: false, error: "round_closed" };
      }
      if (roundNumber !== roundIndex + 1) {
        return { ok: false, error: "wrong_round" };
      }
      if (!playerTeam.has(playerId)) {
        return { ok: false, error: "not_in_game" };
      }
      if (paused || now() >= phaseEndsAt || now() < roundStartedAt) {
        return { ok: false, error: "round_closed" };
      }
      if (answers.has(playerId)) {
        return { ok: false, error: "already_answered" };
      }
      if (!isWellFormed(currentQuestion(), value)) {
        return { ok: false, error: "invalid_answer" };
      }
      answers.set(playerId, { value, elapsedMs: now() - roundStartedAt });
      return { ok: true };
    },

    tick() {
      if (phase === "ended" || paused) {
        return;
      }
      if (phase === "question") {
        if (now() >= phaseEndsAt || allConnectedAnswered()) {
          reveal();
        }
      } else if (now() >= phaseEndsAt) {
        nextRound();
      }
    },

    advance() {
      if (paused) {
        return;
      }
      if (phase === "question") {
        reveal();
      } else if (phase === "reveal") {
        nextRound();
      }
    },

    skipReveal() {
      if (phase === "reveal" && !paused) {
        nextRound();
      }
    },

    pause() {
      if (phase === "ended" || paused) {
        return;
      }
      paused = true;
      pausedAt = now();
      output.broadcast("round:started", roundView());
    },

    resume() {
      if (!paused) {
        return;
      }
      const pausedFor = now() - pausedAt;
      roundStartedAt += pausedFor;
      questionShownAt += pausedFor;
      phaseEndsAt += pausedFor;
      paused = false;
      output.broadcast("round:started", roundView());
    },

    end() {
      endGame("host_ended");
    },

    isEnded() {
      return phase === "ended";
    },

    totals() {
      return {
        teams: teamScores().map((team) => ({ name: team.name, total: team.total })),
        players: deps.players.map((player) => ({
          name: player.displayName,
          points: playerTotals.get(player.id) ?? 0,
        })),
      };
    },
  };
}
