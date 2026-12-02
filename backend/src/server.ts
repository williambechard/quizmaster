// Wires the HTTP app, the room and game services, persistence, the join log, and Socket.IO
// together. Used by the entry point and by integration tests. Without options, everything
// runs in memory, which is how the tests run.
import { createServer, type Server as HttpServer } from "node:http";
import { randomInt } from "node:crypto";
import { createApp } from "./app";
import type { Env } from "./config/env";
import type { AppConfig } from "./config/loadConfig";
import { staticQuestionSets, type QuestionSetSource } from "./data/questionSetCache";
import {
  createMemoryPersistence,
  type GameResultRecord,
  type PersistenceStore,
} from "./data/persistence";
import { createJoinLog, type JoinLog } from "./services/joinLog/joinLog";
import { createMemoryJoinLogSink, type MemoryJoinLogSink } from "./services/joinLog/memorySink";
import { createGameService, type GameService } from "./services/game/gameService";
import { createMemoryResultsStore, type MemoryResultsStore } from "./services/game/resultsStore";
import type { GameOutput } from "./services/game/gameSession";
import { createRoomService, type RoomService } from "./services/rooms/roomService";
import { createWriteQueue, type WriteQueue } from "./services/persistence/writeQueue";
import { hashClientIp } from "./security/hashClientIp";
import { createSocketServer, type RealtimeServer } from "./transport/socket/createSocketServer";

export interface BuildOptions {
  persistence?: PersistenceStore;
  questionSets?: QuestionSetSource;
  queue?: WriteQueue;
  log?: (message: string) => void;
}

export interface QuizServer {
  httpServer: HttpServer;
  realtime: RealtimeServer;
  roomService: RoomService;
  gameService: GameService;
  joinLog: JoinLog;
  joinLogSink: MemoryJoinLogSink;
  results: MemoryResultsStore;
  queue: WriteQueue;
}

/** Uniform random number in [0, 1) from the OS CSPRNG. */
function secureRandom(): number {
  return randomInt(0, 2 ** 31) / 2 ** 31;
}

export function buildServer(env: Env, config: AppConfig, options: BuildOptions = {}): QuizServer {
  const log = options.log ?? (() => undefined);
  const persistence = options.persistence ?? createMemoryPersistence();
  const queue = options.queue ?? createWriteQueue({ maxSize: 1000, log });
  const questionSets = options.questionSets ?? staticQuestionSets(config.questionSets);

  // Join attempts are kept in memory for inspection and written to the database through the queue.
  const joinLogSink = createMemoryJoinLogSink();
  const joinLog = createJoinLog({
    sink: {
      write(row) {
        joinLogSink.write(row);
        queue.enqueue({
          kind: "join_log",
          label: `join attempt (${row.outcome})`,
          run: () => persistence.insertJoinLog(row),
        });
      },
    },
    now: () => new Date(),
    hashIp: (clientIp) => hashClientIp(clientIp, env.JOIN_LOG_HASH_KEY),
  });

  const roomService = createRoomService({
    config,
    creationEnabled: env.ROOM_CREATION_ENABLED,
    joinLog,
    now: () => Date.now(),
    questionSets,
    hooks: {
      onGameCreated: (row) =>
        queue.enqueue({
          kind: "game",
          label: `game ${row.roomCode}`,
          run: () => persistence.insertGame(row),
        }),
      onAudit: (entry) =>
        queue.enqueue({
          kind: "audit",
          label: `audit ${entry.action}`,
          run: () => persistence.insertAudit(entry),
        }),
    },
  });

  const results = createMemoryResultsStore();
  const resultsWriter = {
    write(record: GameResultRecord) {
      results.write(record);
      queue.enqueue({
        kind: "results",
        label: `results for game ${record.gameId}`,
        run: () => persistence.saveGameResult(record),
      });
    },
  };

  // The game service and the socket server reference each other. The game service asks for
  // its output lazily, so the reference is filled in once the socket server exists.
  const outputRef: { outputFor?: (roomCode: string) => GameOutput } = {};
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
    results: resultsWriter,
  });

  const httpServer = createServer(createApp(env, config, roomService, questionSets));
  const realtime = createSocketServer(httpServer, env, config, roomService, gameService);
  outputRef.outputFor = realtime.outputFor;

  return {
    httpServer,
    realtime,
    roomService,
    gameService,
    joinLog,
    joinLogSink,
    results,
    queue,
  };
}
