// Socket connection and session storage for the player app (design/04_realtime_protocol.md).
// The player token is kept in sessionStorage: it survives a reload, not a closed tab
// (plan 002, decision 2).
import { CLIENT_EVENTS, type RoomState } from "@quiz/shared";
import { io, type Socket } from "socket.io-client";

const SESSION_KEY = "quizmaster.player-session";

export interface StoredSession {
  roomCode: string;
  playerToken: string;
}

export type JoinResponse =
  | { ok: true; roomCode: string; playerId: string; playerToken: string; teamId: number }
  | { ok: false; error: string };

export type ResumeResponse =
  { ok: true; roomCode: string; playerId: string; teamId: number } | { ok: false; error: string };

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(import.meta.env.VITE_SERVER_URL, { transports: ["websocket"] });
  }
  return socket;
}

export function loadStoredSession(): StoredSession | null {
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as StoredSession;
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function storeSession(session: StoredSession): void {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearStoredSession(): void {
  sessionStorage.removeItem(SESSION_KEY);
}

function request<T>(event: string, payload: unknown): Promise<T> {
  return new Promise((resolve) => {
    getSocket().emit(event, payload, (response: T) => resolve(response));
  });
}

export function joinRoom(roomCode: string, displayName: string): Promise<JoinResponse> {
  return request<JoinResponse>(CLIENT_EVENTS.roomJoin, { roomCode, displayName });
}

export function resumeRoom(session: StoredSession): Promise<ResumeResponse> {
  return request<ResumeResponse>(CLIENT_EVENTS.sessionResume, session);
}

/** Subscribes to room state pushes. Returns an unsubscribe function. */
export function onRoomState(handler: (state: RoomState) => void): () => void {
  const socketInstance = getSocket();
  const listener = (state: RoomState) => handler(state);
  socketInstance.on("room:state", listener);
  return () => {
    socketInstance.off("room:state", listener);
  };
}
