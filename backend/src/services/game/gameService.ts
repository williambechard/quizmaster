// Owns the running game for each room: starts it, routes answers and host commands to it,
// and advances every game on each server tick (design/04_realtime_protocol.md).
import type { AppConfig } from "../../config/loadConfig";
import type { RoomService } from "../rooms/roomService";
import {
  createGameSession,
  type GameOutput,
  type GameSession,
  type ResultsWriter,
  type SubmitResult,
} from "./gameSession";
import type { AnswerValue } from "../../engine/scoring/scoreAnswer";

export type HostAction = "advance" | "skipReveal" | "pause" | "resume" | "end";

export interface GameServiceDeps {
  config: AppConfig;
  roomService: RoomService;
  now: () => number;
  rng: () => number;
  outputFor: (roomCode: string) => GameOutput;
  results: ResultsWriter;
}

export interface GameService {
  begin(roomCode: string): boolean;
  submit(
    roomCode: string,
    playerId: string,
    roundNumber: number,
    value: AnswerValue,
  ): SubmitResult | { ok: false; error: "not_running" };
  control(roomCode: string, action: HostAction): boolean;
  /** True while a game is running (not yet ended) in the room. */
  isRunning(roomCode: string): boolean;
  tick(): void;
}

export function createGameService(deps: GameServiceDeps): GameService {
  const sessions = new Map<string, GameSession>();

  return {
    begin(roomCode) {
      const setup = deps.roomService.gameSetup(roomCode);
      if (!setup) {
        return false;
      }
      const session = createGameSession({
        gameId: setup.gameId,
        roomCode,
        set: setup.set,
        rounds: setup.rounds,
        timeLimitSeconds: setup.timeLimitSeconds,
        teams: setup.teams,
        players: setup.players,
        game: deps.config.game,
        bonuses: deps.config.bonuses,
        rng: deps.rng,
        now: deps.now,
        output: deps.outputFor(roomCode),
        results: deps.results,
        connectedPlayerIds: () => deps.roomService.connectedPlayerIds(roomCode),
      });
      sessions.set(roomCode, session);
      session.start();
      return true;
    },

    submit(roomCode, playerId, roundNumber, value) {
      const session = sessions.get(roomCode);
      if (!session || session.isEnded()) {
        return { ok: false, error: "not_running" };
      }
      return session.submit(playerId, roundNumber, value);
    },

    control(roomCode, action) {
      const session = sessions.get(roomCode);
      if (!session || session.isEnded()) {
        return false;
      }
      switch (action) {
        case "advance":
          session.advance();
          break;
        case "skipReveal":
          session.skipReveal();
          break;
        case "pause":
          session.pause();
          break;
        case "resume":
          session.resume();
          break;
        case "end":
          session.end();
          break;
      }
      return true;
    },

    isRunning(roomCode) {
      const session = sessions.get(roomCode);
      return session !== undefined && !session.isEnded();
    },

    tick() {
      for (const [roomCode, session] of sessions) {
        session.tick();
        if (session.isEnded()) {
          sessions.delete(roomCode);
        }
      }
    },
  };
}
