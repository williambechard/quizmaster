// Socket.IO transport for live room and game traffic. Every incoming payload is validated with
// the shared schema before it reaches a service. Host events check the host token that was
// presented when the host socket connected (design/17_security.md).
import type { Server as HttpServer } from "node:http";
import {
  CLIENT_EVENTS,
  SERVER_EVENTS,
  answerPayloadSchema,
  heartbeatPayloadSchema,
  hostAuthSchema,
  joinPayloadSchema,
  removeSeatPayloadSchema,
  resetPayloadSchema,
  resumePayloadSchema,
  roomChannel,
  startPayloadSchema,
} from "@quiz/shared";
import { Server, type Socket } from "socket.io";
import type { AppConfig } from "../../config/loadConfig";
import type { Env } from "../../config/env";
import type { GameOutput } from "../../services/game/gameSession";
import type { GameService, HostAction } from "../../services/game/gameService";
import type { RoomService } from "../../services/rooms/roomService";
import { createRateLimiter } from "../../security/rateLimiter";
import { clientIpFromForwardedFor } from "../http/clientIp";
import { isAllowedOrigin } from "../http/middleware/cors";

export const MAX_SOCKET_PAYLOAD_BYTES = 16 * 1024;
const EVENTS_PER_WINDOW = 30;
const EVENT_WINDOW_MS = 10_000;
const SWEEP_INTERVAL_MS = 30_000;
const GAME_TICK_MS = 250;

export interface RealtimeServer {
  io: Server;
  outputFor(roomCode: string): GameOutput;
  /** Closes timed-out rooms and pushes the new state to anyone still listening. */
  sweep(): void;
  /** Stops the timers. Call before closing the HTTP server. */
  dispose(): void;
}

type Ack = (response: Record<string, unknown>) => void;

function respond(ack: unknown, response: Record<string, unknown>): void {
  if (typeof ack === "function") {
    (ack as Ack)(response);
  }
}

function clientIpOf(socket: Socket): string {
  return clientIpFromForwardedFor(
    socket.handshake.headers["x-forwarded-for"],
    socket.handshake.address,
  );
}

const HOST_ACTIONS: Record<string, HostAction> = {
  [CLIENT_EVENTS.hostNext]: "advance",
  [CLIENT_EVENTS.hostSkipReveal]: "skipReveal",
  [CLIENT_EVENTS.hostPause]: "pause",
  [CLIENT_EVENTS.hostResume]: "resume",
  [CLIENT_EVENTS.hostEnd]: "end",
};

export function createSocketServer(
  httpServer: HttpServer,
  env: Env,
  config: AppConfig,
  roomService: RoomService,
  gameService: GameService,
): RealtimeServer {
  const io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        callback(null, isAllowedOrigin(origin, env));
      },
      credentials: false,
    },
    maxHttpBufferSize: MAX_SOCKET_PAYLOAD_BYTES,
    serveClient: false,
  });

  const eventLimiter = createRateLimiter({
    limit: EVENTS_PER_WINDOW,
    windowMs: EVENT_WINDOW_MS,
    now: () => Date.now(),
  });

  function broadcastRoom(roomCode: string): void {
    const state = roomService.snapshot(roomCode);
    if (state) {
      io.to(roomChannel(roomCode)).emit(SERVER_EVENTS.roomState, state);
    }
  }

  function outputFor(roomCode: string): GameOutput {
    return {
      broadcast(name, payload) {
        io.to(roomChannel(roomCode)).emit(name, payload);
      },
      toPlayer(playerId, name, payload) {
        const socketId = roomService.socketIdForPlayer(roomCode, playerId);
        if (socketId) {
          io.to(socketId).emit(name, payload);
        }
      },
    };
  }

  // Connection cap, plus host authentication from the handshake (never from the query string).
  io.use((socket, next) => {
    if (io.engine.clientsCount > config.game.limits.maxSocketsTotal) {
      next(new Error("too_many_connections"));
      return;
    }
    const hostAuth = hostAuthSchema.safeParse(socket.handshake.auth);
    if (hostAuth.success) {
      const attached = roomService.attachHostSocket(
        hostAuth.data.roomCode,
        hostAuth.data.hostToken,
        socket.id,
      );
      if (!attached.ok) {
        next(new Error("unauthorized"));
        return;
      }
      socket.data.hostOf = hostAuth.data.roomCode;
      socket.data.hostToken = hostAuth.data.hostToken;
      void socket.join(roomChannel(hostAuth.data.roomCode));
    }
    next();
  });

  function hostTokenFor(socket: Socket, roomCode: string): string | null {
    return socket.data.hostOf === roomCode && typeof socket.data.hostToken === "string"
      ? socket.data.hostToken
      : null;
  }

  function seatJoined(socket: Socket, roomCode: string, playerId: string): void {
    roomService.attachPlayerSocket(roomCode, playerId, socket.id);
    socket.data.playerId = playerId;
    socket.data.playerOf = roomCode;
    void socket.join(roomChannel(roomCode));
  }

  io.on("connection", (socket) => {
    // A host socket (the lobby or the projector) gets the current room state on connect. Without
    // this, a socket that connects between changes gets no state until the next change.
    if (typeof socket.data.hostOf === "string") {
      const state = roomService.snapshot(socket.data.hostOf);
      if (state) {
        socket.emit(SERVER_EVENTS.roomState, state);
      }
    }

    // Excess events are dropped without an answer, so spam gets no feedback.
    socket.use((_packet, next) => {
      if (eventLimiter.isLimited(socket.id)) {
        return;
      }
      eventLimiter.record(socket.id);
      next();
    });

    socket.on(CLIENT_EVENTS.roomJoin, (raw: unknown, ack: unknown) => {
      const parsed = joinPayloadSchema.safeParse(raw);
      if (!parsed.success) {
        respond(ack, { ok: false, error: "invalid_payload" });
        return;
      }
      const result = roomService.joinRoom({
        clientIp: clientIpOf(socket),
        roomCode: parsed.data.roomCode,
        displayName: parsed.data.displayName,
      });
      if (!result.ok) {
        respond(ack, { ok: false, error: result.error });
        return;
      }
      seatJoined(socket, result.roomCode, result.playerId);
      respond(ack, {
        ok: true,
        roomCode: result.roomCode,
        playerId: result.playerId,
        playerToken: result.playerToken,
        teamId: result.teamId,
      });
      broadcastRoom(result.roomCode);
    });

    socket.on(CLIENT_EVENTS.sessionResume, (raw: unknown, ack: unknown) => {
      const parsed = resumePayloadSchema.safeParse(raw);
      if (!parsed.success) {
        respond(ack, { ok: false, error: "invalid_payload" });
        return;
      }
      // Only a game in progress can be rejoined after a reload. In the lobby or after the game has
      // ended, the phone starts again from the room code screen.
      if (!gameService.isRunning(parsed.data.roomCode)) {
        respond(ack, { ok: false, error: "resume_refused" });
        return;
      }
      const result = roomService.resumePlayer({
        roomCode: parsed.data.roomCode,
        playerToken: parsed.data.playerToken,
      });
      if (!result.ok) {
        respond(ack, { ok: false, error: result.error });
        return;
      }
      seatJoined(socket, result.roomCode, result.playerId);
      respond(ack, {
        ok: true,
        roomCode: result.roomCode,
        playerId: result.playerId,
        teamId: result.teamId,
      });
      broadcastRoom(result.roomCode);
    });

    socket.on(CLIENT_EVENTS.answer, (raw: unknown, ack: unknown) => {
      const parsed = answerPayloadSchema.safeParse(raw);
      if (!parsed.success) {
        respond(ack, { ok: false, error: "invalid_payload" });
        return;
      }
      const playerId = socket.data.playerId;
      if (typeof playerId !== "string" || socket.data.playerOf !== parsed.data.roomCode) {
        respond(ack, { ok: false, error: "not_in_game" });
        return;
      }
      const result = gameService.submit(
        parsed.data.roomCode,
        playerId,
        parsed.data.roundNumber,
        parsed.data.answer,
      );
      respond(ack, result.ok ? { ok: true } : { ok: false, error: result.error });
    });

    socket.on(CLIENT_EVENTS.heartbeat, (raw: unknown, ack: unknown) => {
      const parsed = heartbeatPayloadSchema.safeParse(raw);
      if (!parsed.success || hostTokenFor(socket, parsed.data.roomCode) === null) {
        respond(ack, { ok: false, error: "unauthorized" });
        return;
      }
      roomService.touchHost(socket.id);
      respond(ack, { ok: true });
    });

    socket.on(CLIENT_EVENTS.start, (raw: unknown, ack: unknown) => {
      const parsed = startPayloadSchema.safeParse(raw);
      if (!parsed.success) {
        respond(ack, { ok: false, error: "invalid_payload" });
        return;
      }
      const token = hostTokenFor(socket, parsed.data.roomCode);
      if (token === null) {
        respond(ack, { ok: false, error: "forbidden" });
        return;
      }
      const result = roomService.startRoom(parsed.data.roomCode, token);
      if (!result.ok) {
        respond(ack, { ok: false, error: result.error });
        return;
      }
      gameService.begin(parsed.data.roomCode);
      // The count of players and teams is locked now, so each phone can be told its team.
      const setup = roomService.gameSetup(parsed.data.roomCode);
      for (const player of setup?.players ?? []) {
        const team = setup?.teams.find((candidate) => candidate.id === player.teamId);
        const socketId = roomService.socketIdForPlayer(parsed.data.roomCode, player.id);
        if (team && socketId) {
          io.to(socketId).emit(SERVER_EVENTS.teamAssigned, {
            teamId: team.id,
            name: team.name,
            color: team.color,
            emblem: team.emblem,
          });
        }
      }
      respond(ack, { ok: true });
      broadcastRoom(parsed.data.roomCode);
    });

    socket.on(CLIENT_EVENTS.removeSeat, (raw: unknown, ack: unknown) => {
      const parsed = removeSeatPayloadSchema.safeParse(raw);
      if (!parsed.success) {
        respond(ack, { ok: false, error: "invalid_payload" });
        return;
      }
      const token = hostTokenFor(socket, parsed.data.roomCode);
      if (token === null) {
        respond(ack, { ok: false, error: "forbidden" });
        return;
      }
      const result = roomService.removeSeat(parsed.data.roomCode, token, parsed.data.playerId);
      if (!result.ok) {
        respond(ack, { ok: false, error: result.error });
        return;
      }
      if (result.removedSocketId) {
        const removed = io.sockets.sockets.get(result.removedSocketId);
        removed?.emit(SERVER_EVENTS.error, { error: "seat_removed" });
        removed?.leave(roomChannel(parsed.data.roomCode));
      }
      respond(ack, { ok: true });
      broadcastRoom(parsed.data.roomCode);
    });

    socket.on(CLIENT_EVENTS.hostReset, (raw: unknown, ack: unknown) => {
      const parsed = resetPayloadSchema.safeParse(raw);
      if (!parsed.success) {
        respond(ack, { ok: false, error: "invalid_payload" });
        return;
      }
      const token = hostTokenFor(socket, parsed.data.roomCode);
      if (token === null) {
        respond(ack, { ok: false, error: "forbidden" });
        return;
      }
      if (gameService.isRunning(parsed.data.roomCode)) {
        respond(ack, { ok: false, error: "game_running" });
        return;
      }
      const { roomCode, ...settings } = parsed.data;
      const result = roomService.resetRoom(roomCode, token, settings);
      if (!result.ok) {
        respond(ack, { ok: false, error: result.error });
        return;
      }
      respond(ack, { ok: true });
      broadcastRoom(parsed.data.roomCode);
    });

    for (const [event, action] of Object.entries(HOST_ACTIONS)) {
      socket.on(event, (raw: unknown, ack: unknown) => {
        const parsed = startPayloadSchema.safeParse(raw);
        if (!parsed.success) {
          respond(ack, { ok: false, error: "invalid_payload" });
          return;
        }
        if (hostTokenFor(socket, parsed.data.roomCode) === null) {
          respond(ack, { ok: false, error: "forbidden" });
          return;
        }
        const ran = gameService.control(parsed.data.roomCode, action);
        respond(ack, ran ? { ok: true } : { ok: false, error: "not_running" });
      });
    }

    socket.on("disconnect", () => {
      for (const roomCode of roomService.detachSocket(socket.id)) {
        broadcastRoom(roomCode);
      }
    });
  });

  function sweep(): void {
    const result = roomService.sweep();
    for (const closed of result.closed) {
      io.to(roomChannel(closed.roomCode)).emit(SERVER_EVENTS.roomState, closed);
    }
    for (const roomCode of result.changed) {
      broadcastRoom(roomCode);
    }
  }

  const sweepTimer = setInterval(sweep, SWEEP_INTERVAL_MS);
  const gameTimer = setInterval(() => {
    gameService.tick();
  }, GAME_TICK_MS);
  sweepTimer.unref();
  gameTimer.unref();

  return {
    io,
    outputFor,
    sweep,
    dispose() {
      clearInterval(sweepTimer);
      clearInterval(gameTimer);
    },
  };
}
