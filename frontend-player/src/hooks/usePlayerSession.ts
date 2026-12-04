// Player session state: joining a room, resuming after a reload, the live room state, and the
// current round, reveal, bonus, and end.
import { useEffect, useState } from "react";
import {
  SERVER_EVENTS,
  type BonusAnnouncement,
  type GameEnded,
  type PlayerResult,
  type RevealView,
  type RoomState,
  type RoundView,
} from "@quiz/shared";
import {
  clearStoredSession,
  joinRoom,
  loadStoredSession,
  onRoomState,
  onServerEvent,
  resumeRoom,
  storeSession,
  submitAnswer,
} from "../services/roomSocket";

export type PlayerView =
  { status: "join" } | { status: "waiting"; roomCode: string; playerId: string; teamId: number };

export interface PlayerSession {
  view: PlayerView;
  room: RoomState | null;
  round: RoundView | null;
  reveal: RevealView | null;
  result: PlayerResult | null;
  bonus: BonusAnnouncement | null;
  ended: GameEnded | null;
  /** Returns an error code, or null when the join worked. */
  join(roomCode: string, displayName: string): Promise<string | null>;
  /** Returns an error code, or null when the answer was accepted. */
  answer(value: string | number): Promise<string | null>;
}

export function usePlayerSession(): PlayerSession {
  const [view, setView] = useState<PlayerView>({ status: "join" });
  const [room, setRoom] = useState<RoomState | null>(null);
  const [round, setRound] = useState<RoundView | null>(null);
  const [reveal, setReveal] = useState<RevealView | null>(null);
  const [result, setResult] = useState<PlayerResult | null>(null);
  const [bonus, setBonus] = useState<BonusAnnouncement | null>(null);
  const [ended, setEnded] = useState<GameEnded | null>(null);
  const [roomCode, setRoomCode] = useState<string | null>(null);

  useEffect(() => {
    const stored = loadStoredSession();
    if (stored) {
      void resumeRoom(stored).then((response) => {
        if (response.ok) {
          setRoomCode(response.roomCode);
          setView({
            status: "waiting",
            roomCode: response.roomCode,
            playerId: response.playerId,
            teamId: response.teamId,
          });
        } else {
          clearStoredSession();
        }
      });
    }
    const unsubscribers = [
      onRoomState((state) => {
        setRoom((current) => (current && current.version > state.version ? current : state));
      }),
      onServerEvent<RoundView>(SERVER_EVENTS.roundStarted, (payload) => {
        setRound(payload);
        setReveal(null);
        setResult(null);
      }),
      onServerEvent<RevealView>(SERVER_EVENTS.roundRevealed, (payload) => {
        setReveal(payload);
        setRound(null);
      }),
      onServerEvent<PlayerResult>(SERVER_EVENTS.playerResult, (payload) => setResult(payload)),
      onServerEvent<BonusAnnouncement>(SERVER_EVENTS.bonusAnnounced, (payload) =>
        setBonus(payload),
      ),
      onServerEvent<GameEnded>(SERVER_EVENTS.gameEnded, (payload) => {
        if (payload.reason === "host_ended") {
          // The host ended the game early: forget this room and show the code entry screen.
          clearStoredSession();
          setRoomCode(null);
          setView({ status: "join" });
          setRoom(null);
          setRound(null);
          setReveal(null);
          setResult(null);
          setBonus(null);
          setEnded(null);
          return;
        }
        setEnded(payload);
      }),
    ];
    return () => {
      for (const unsubscribe of unsubscribers) {
        unsubscribe();
      }
    };
  }, []);

  async function join(code: string, displayName: string): Promise<string | null> {
    const response = await joinRoom(code, displayName);
    if (!response.ok) {
      return response.error;
    }
    storeSession({ roomCode: response.roomCode, playerToken: response.playerToken });
    setRoomCode(response.roomCode);
    setView({
      status: "waiting",
      roomCode: response.roomCode,
      playerId: response.playerId,
      teamId: response.teamId,
    });
    return null;
  }

  async function answer(value: string | number): Promise<string | null> {
    if (!round || !roomCode) {
      return "round_closed";
    }
    const response = await submitAnswer(roomCode, round.roundNumber, value);
    return response.ok ? null : response.error;
  }

  return { view, room, round, reveal, result, bonus, ended, join, answer };
}
