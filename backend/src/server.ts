// Wires the HTTP app, the room service, the join log, and Socket.IO together.
// Used by the entry point and by integration tests.
import { createServer, type Server as HttpServer } from "node:http";
import { createApp } from "./app";
import type { Env } from "./config/env";
import type { AppConfig } from "./config/loadConfig";
import { createJoinLog, type JoinLog } from "./services/joinLog/joinLog";
import { createMemoryJoinLogSink, type MemoryJoinLogSink } from "./services/joinLog/memorySink";
import { createRoomService, type RoomService } from "./services/rooms/roomService";
import { hashClientIp } from "./security/hashClientIp";
import { createSocketServer, type RealtimeServer } from "./transport/socket/createSocketServer";

export interface QuizServer {
  httpServer: HttpServer;
  realtime: RealtimeServer;
  roomService: RoomService;
  joinLog: JoinLog;
  joinLogSink: MemoryJoinLogSink;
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
  const httpServer = createServer(createApp(env, config, roomService));
  const realtime = createSocketServer(httpServer, env, config, roomService);
  return { httpServer, realtime, roomService, joinLog, joinLogSink };
}
