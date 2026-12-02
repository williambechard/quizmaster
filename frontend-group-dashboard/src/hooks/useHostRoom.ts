// Host connection for one room: live state, start, seat removal, and the heartbeat that keeps
// a free Render instance awake during the lobby (design/13_deployment.md).
import { useEffect, useState } from "react";
import { CLIENT_EVENTS, SERVER_EVENTS, type RoomState } from "@quiz/shared";
import { io, type Socket } from "socket.io-client";

const HEARTBEAT_MS = 60_000;

export interface HostRoom {
  room: RoomState | null;
  error: string | null;
  start(): Promise<string | null>;
  removeSeat(playerId: string): Promise<string | null>;
}

function ask(
  socket: Socket,
  event: string,
  payload: unknown,
): Promise<{ ok: boolean; error?: string }> {
  return new Promise((resolve) => {
    socket.emit(event, payload, (response: { ok: boolean; error?: string }) => resolve(response));
  });
}

export function useHostRoom(roomCode: string, hostToken: string | null): HostRoom {
  const [room, setRoom] = useState<RoomState | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!hostToken) {
      setError("missing_host_token");
      return;
    }
    const connection = io(import.meta.env.VITE_SERVER_URL, {
      transports: ["websocket"],
      auth: { role: "host", roomCode, hostToken },
    });
    const onState = (state: RoomState) => setRoom(state);
    connection.on(SERVER_EVENTS.roomState, onState);
    connection.on("connect_error", () => setError("connection_refused"));
    const heartbeat = setInterval(() => {
      connection.emit(CLIENT_EVENTS.heartbeat, { roomCode });
    }, HEARTBEAT_MS);
    setSocket(connection);
    return () => {
      clearInterval(heartbeat);
      connection.disconnect();
    };
  }, [roomCode, hostToken]);

  async function start(): Promise<string | null> {
    if (!socket) return "not_connected";
    const response = await ask(socket, CLIENT_EVENTS.start, { roomCode });
    return response.ok ? null : (response.error ?? "unknown");
  }

  async function removeSeat(playerId: string): Promise<string | null> {
    if (!socket) return "not_connected";
    const response = await ask(socket, CLIENT_EVENTS.removeSeat, { roomCode, playerId });
    return response.ok ? null : (response.error ?? "unknown");
  }

  return { room, error, start, removeSeat };
}
