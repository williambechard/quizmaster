// Socket.IO server. Event handlers are added in the realtime plan.
// Payload size is capped at 16 KB (design/17_security.md, "Input validation").
import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import type { Env } from "../../config/env";
import { isAllowedOrigin } from "../http/middleware/cors";

export const MAX_SOCKET_PAYLOAD_BYTES = 16 * 1024;

export function createSocketServer(httpServer: HttpServer, env: Env): Server {
  return new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        callback(null, isAllowedOrigin(origin, env));
      },
      credentials: false,
    },
    maxHttpBufferSize: MAX_SOCKET_PAYLOAD_BYTES,
    serveClient: false,
  });
}
