// Host connection for one room: live state, game events, start, seat removal, game controls,
// and the heartbeat that keeps a free Render instance awake during the lobby.
import { useEffect, useState } from "react";
import {
  CLIENT_EVENTS,
  SERVER_EVENTS,
  type BonusAnnouncement,
  type GameEnded,
  type RevealView,
  type RoomSettings,
  type RoomState,
  type RoundView,
} from "@quiz/shared";
import { io, type Socket } from "socket.io-client";

const HEARTBEAT_MS = 60_000;

export interface HostRoom {
  room: RoomState | null;
  round: RoundView | null;
  reveal: RevealView | null;
  bonus: BonusAnnouncement | null;
  ended: GameEnded | null;
  error: string | null;
  start(): Promise<string | null>;
  removeSeat(playerId: string): Promise<string | null>;
  control(event: "next" | "pause" | "resume" | "end"): Promise<string | null>;
  /** Puts the ended game's room back in the lobby with the same players and code, using new settings. */
  resetGame(settings: RoomSettings): Promise<string | null>;
}

type Ack = { ok: boolean; error?: string };

function ask(socket: Socket, event: string, payload: unknown): Promise<Ack> {
  return new Promise((resolve) => {
    socket.emit(event, payload, (response: Ack) => resolve(response));
  });
}

const CONTROL_EVENTS = {
  next: CLIENT_EVENTS.hostNext,
  pause: CLIENT_EVENTS.hostPause,
  resume: CLIENT_EVENTS.hostResume,
  end: CLIENT_EVENTS.hostEnd,
} as const;

export function useHostRoom(roomCode: string, hostToken: string | null): HostRoom {
  const [room, setRoom] = useState<RoomState | null>(null);
  const [round, setRound] = useState<RoundView | null>(null);
  const [reveal, setReveal] = useState<RevealView | null>(null);
  const [bonus, setBonus] = useState<BonusAnnouncement | null>(null);
  const [ended, setEnded] = useState<GameEnded | null>(null);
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
    connection.on(SERVER_EVENTS.roomState, (state: RoomState) => {
      setRoom(state);
      if (state.phase === "lobby") {
        // A reset (or a fresh lobby) clears the last game's screens.
        setRound(null);
        setReveal(null);
        setBonus(null);
        setEnded(null);
      }
    });
    connection.on(SERVER_EVENTS.roundStarted, (payload: RoundView) => {
      setRound(payload);
      setReveal(null);
    });
    connection.on(SERVER_EVENTS.roundRevealed, (payload: RevealView) => {
      // The round stays set, so the projector can mark the options in place.
      setReveal(payload);
    });
    connection.on(SERVER_EVENTS.bonusAnnounced, (payload: BonusAnnouncement) => setBonus(payload));
    connection.on(SERVER_EVENTS.gameEnded, (payload: GameEnded) => {
      // The round is over, so its question and countdown leave the projector.
      setRound(null);
      setEnded(payload);
    });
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

  async function control(action: "next" | "pause" | "resume" | "end"): Promise<string | null> {
    if (!socket) return "not_connected";
    const response = await ask(socket, CONTROL_EVENTS[action], { roomCode });
    return response.ok ? null : (response.error ?? "unknown");
  }

  async function resetGame(settings: RoomSettings): Promise<string | null> {
    if (!socket) return "not_connected";
    const response = await ask(socket, CLIENT_EVENTS.hostReset, { roomCode, ...settings });
    return response.ok ? null : (response.error ?? "unknown");
  }

  return { room, round, reveal, bonus, ended, error, start, removeSeat, control, resetGame };
}
