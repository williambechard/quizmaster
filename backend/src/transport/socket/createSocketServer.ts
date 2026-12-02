// Socket.IO transport for live room traffic. Every incoming payload is validated with the
// shared schema before it reaches the room service. Host events check the host token that
// was presented when the host socket connected (design/17_security.md).
import type { Server as HttpServer } from "node:http";
import {
  CLIENT_EVENTS,
  SERVER_EVENTS,
  heartbeatPayloadSchema,
  hostAuthSchema,
  joinPayloadSchema,
  removeSeatPayloadSchema,
  resumePayloadSchema,
  roomChannel,
  startPayloadSchema,
} from "@quiz/shared";
import { Server, type Socket } from "socket.io";
import type { AppConfig } from "../../config/loadConfig";
import type { Env } from "../../config/env";
import type { RoomService } from "../../services/rooms/roomService";
import { createRateLimiter } from "../../security/rateLimiter";
import { clientIpFromForwardedFor } from "../http/clientIp";
import { isAllowedOrigin } from "../http/middleware/cors";

export const MAX_SOCKET_PAYLOAD_BYTES = 16 * 1024;
const EVENTS_PER_WINDOW = 30;
const EVENT_WINDOW_MS = 10_000;
const SWEEP_INTERVAL_MS = 30_000;

export interface RealtimeServer {
  io: Server;
  /** Closes timed-out rooms and pushes the new state to anyone still listening. */
  sweep(): void;
  /** Stops the sweep timer. Call before closing the HTTP server. */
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

export function createSocketServer(
  httpServer: HttpServer,
  env: Env,
  config: AppConfig,
  roomService: RoomService,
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

  function broadcast(roomCode: string): void {
    const state = roomService.snapshot(roomCode);
    if (state) {
      io.to(roomChannel(roomCode)).emit(SERVER_EVENTS.roomState, state);
    }
  }

  // Socket.IO checks the origin before the handshake. This middleware enforces the
  // connection cap and authenticates the host connection.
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

  io.on("connection", (socket) => {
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
      roomService.attachPlayerSocket(result.roomCode, result.playerId, socket.id);
      void socket.join(roomChannel(result.roomCode));
      respond(ack, {
        ok: true,
        roomCode: result.roomCode,
        playerId: result.playerId,
        playerToken: result.playerToken,
        teamId: result.teamId,
      });
      broadcast(result.roomCode);
    });

    socket.on(CLIENT_EVENTS.sessionResume, (raw: unknown, ack: unknown) => {
      const parsed = resumePayloadSchema.safeParse(raw);
      if (!parsed.success) {
        respond(ack, { ok: false, error: "invalid_payload" });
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
      roomService.attachPlayerSocket(result.roomCode, result.playerId, socket.id);
      void socket.join(roomChannel(result.roomCode));
      respond(ack, {
        ok: true,
        roomCode: result.roomCode,
        playerId: result.playerId,
        teamId: result.teamId,
      });
      broadcast(result.roomCode);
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
      respond(ack, result.ok ? { ok: true } : { ok: false, error: result.error });
      if (result.ok) {
        broadcast(parsed.data.roomCode);
      }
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
      broadcast(parsed.data.roomCode);
    });

    socket.on("disconnect", () => {
      for (const roomCode of roomService.detachSocket(socket.id)) {
        broadcast(roomCode);
      }
    });
  });

  const timer = setInterval(() => {
    sweep();
  }, SWEEP_INTERVAL_MS);
  timer.unref();

  function sweep(): void {
    const result = roomService.sweep();
    for (const closed of result.closed) {
      io.to(roomChannel(closed.roomCode)).emit(SERVER_EVENTS.roomState, closed);
    }
    for (const roomCode of result.changed) {
      broadcast(roomCode);
    }
  }

  return {
    io,
    sweep,
    dispose() {
      clearInterval(timer);
    },
  };
}
