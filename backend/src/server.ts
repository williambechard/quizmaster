// Wires the HTTP app, the room and game services, the join log, and Socket.IO together.
// Used by the entry point and by integration tests.
import { createServer, type Server as HttpServer } from "node:http";
import { randomInt } from "node:crypto";
import { createApp } from "./app";
import type { Env } from "./config/env";
import type { AppConfig } from "./config/loadConfig";
import { createJoinLog, type JoinLog } from "./services/joinLog/joinLog";
import { createMemoryJoinLogSink, type MemoryJoinLogSink } from "./services/joinLog/memorySink";
import { createGameService, type GameService } from "./services/game/gameService";
import { createMemoryResultsStore, type MemoryResultsStore } from "./services/game/resultsStore";
import type { GameOutput } from "./services/game/gameSession";
import { createRoomService, type RoomService } from "./services/rooms/roomService";
import { hashClientIp } from "./security/hashClientIp";
import { createSocketServer, type RealtimeServer } from "./transport/socket/createSocketServer";

export interface QuizServer {
  httpServer: HttpServer;
  realtime: RealtimeServer;
  roomService: RoomService;
  gameService: GameService;
  joinLog: JoinLog;
  joinLogSink: MemoryJoinLogSink;
  results: MemoryResultsStore;
}

/** Uniform random number in [0, 1) from the OS CSPRNG. */
function secureRandom(): number {
  return randomInt(0, 2 ** 31) / 2 ** 31;
}

export function buildServer(env: Env, config: AppConfig): QuizServer {
  const joinLogSink = createMemoryJoinLogSink();
  const joinLog = createJoinLog({
    sink: joinLogSink,
    now: () => new Date(),
    hashIp: (clientIp) => hashClientIp(clientIp, env.JOIN_LOG_HASH_KEY),
  });
  const roomService = createRoomService({
    config,
    creationEnabled: env.ROOM_CREATION_ENABLED,
    joinLog,
    now: () => Date.now(),
  });

  // The game service and the socket server reference each other. The game service asks for
  // its output lazily, so the reference is filled in once the socket server exists.
  const outputRef: { outputFor?: (roomCode: string) => GameOutput } = {};
  const results = createMemoryResultsStore();
  const gameService = createGameService({
    config,
    roomService,
    now: () => Date.now(),
    rng: secureRandom,
    outputFor: (roomCode) => {
      if (!outputRef.outputFor) {
        throw new Error("realtime server is not ready");
      }
      return outputRef.outputFor(roomCode);
    },
    results,
  });

  const httpServer = createServer(createApp(env, config, roomService));
  const realtime = createSocketServer(httpServer, env, config, roomService, gameService);
  outputRef.outputFor = realtime.outputFor;

  return { httpServer, realtime, roomService, gameService, joinLog, joinLogSink, results };
}
