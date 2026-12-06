// Player session state: joining a room, resuming after a reload, the live room state, and the
// current round, reveal, bonus, and end.
import { useCallback, useEffect, useRef, useState } from "react";
import {
  SERVER_EVENTS,
  type BonusAnnouncement,
  type GameEnded,
  type PlayerResult,
  type RevealView,
  type RoomState,
  type RoundView,
  type TeamAssignment,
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
import { phoneAudio } from "../lib/audio";

export type PlayerView =
  { status: "join" } | { status: "waiting"; roomCode: string; playerId: string; teamId: number };

export interface PlayerSession {
  view: PlayerView;
  room: RoomState | null;
  round: RoundView | null;
  reveal: RevealView | null;
  /** The round's deadline, used as the seed for the reveal timing (the same seed the projector uses). */
  revealSeed: number;
  /** This player's team, once the host has started the game. Null before that. */
  assignment: TeamAssignment | null;
  result: PlayerResult | null;
  bonus: BonusAnnouncement | null;
  ended: GameEnded | null;
  /** Error code explaining why the join screen is showing unprompted, e.g. "seat_removed". */
  notice: string | null;
  /** Returns an error code, or null when the join worked. */
  join(roomCode: string, displayName: string): Promise<string | null>;
  /** Returns an error code, or null when the answer was accepted. */
  answer(value: string | number): Promise<string | null>;
  /** Forgets the room and returns to the room code and name screen. */
  leave(): void;
}

export function usePlayerSession(): PlayerSession {
  const [view, setView] = useState<PlayerView>({ status: "join" });
  const [room, setRoom] = useState<RoomState | null>(null);
  const [round, setRound] = useState<RoundView | null>(null);
  const [reveal, setReveal] = useState<RevealView | null>(null);
  const [revealSeed, setRevealSeed] = useState(0);
  // The deadline of the round in play, kept so the reveal can use the projector's timing seed.
  const roundSeed = useRef(0);
  const [result, setResult] = useState<PlayerResult | null>(null);
  const [bonus, setBonus] = useState<BonusAnnouncement | null>(null);
  const [ended, setEnded] = useState<GameEnded | null>(null);
  const [assignment, setAssignment] = useState<TeamAssignment | null>(null);
  // Why the phone is back on the join screen without the player choosing to leave, e.g. a removal.
  const [notice, setNotice] = useState<string | null>(null);
  const [roomCode, setRoomCode] = useState<string | null>(null);

  // Clears this player's room and every screen state, and shows the code entry screen.
  const resetToJoin = useCallback((): void => {
    clearStoredSession();
    setRoomCode(null);
    setView({ status: "join" });
    setRoom(null);
    setAssignment(null);
    setRound(null);
    setReveal(null);
    setResult(null);
    setBonus(null);
    setEnded(null);
  }, []);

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
      onServerEvent<TeamAssignment>(SERVER_EVENTS.teamAssigned, (payload) => {
        setAssignment(payload);
        setView((current) =>
          current.status === "waiting" ? { ...current, teamId: payload.teamId } : current,
        );
      }),
      onRoomState((state) => {
        setRoom((current) => (current && current.version > state.version ? current : state));
        if (state.phase === "lobby") {
          // The host reset the room for another game: clear the last game's screens.
          setRound(null);
          setReveal(null);
          setResult(null);
          setBonus(null);
          setEnded(null);
        }
      }),
      onServerEvent<RoundView>(SERVER_EVENTS.roundStarted, (payload) => {
        roundSeed.current = payload.deadlineMs;
        setRound(payload);
        setReveal(null);
        setResult(null);
      }),
      onServerEvent<RevealView>(SERVER_EVENTS.roundRevealed, (payload) => {
        setRevealSeed(roundSeed.current);
        setReveal(payload);
      }),
      onServerEvent<PlayerResult>(SERVER_EVENTS.playerResult, (payload) => setResult(payload)),
      onServerEvent<BonusAnnouncement>(SERVER_EVENTS.bonusAnnounced, (payload) =>
        setBonus(payload),
      ),
      onServerEvent<GameEnded>(SERVER_EVENTS.gameEnded, (payload) => {
        if (payload.reason === "host_ended") {
          // The host ended the game early: forget this room and show the code entry screen.
          resetToJoin();
          return;
        }
        setEnded(payload);
      }),
      onServerEvent<{ error: string }>(SERVER_EVENTS.error, (payload) => {
        if (payload.error === "seat_removed") {
          // The host removed this player from the room. Forget the room and say why.
          resetToJoin();
          setNotice("seat_removed");
        }
      }),
    ];
    return () => {
      for (const unsubscribe of unsubscribers) {
        unsubscribe();
      }
    };
  }, [resetToJoin]);

  async function join(code: string, displayName: string): Promise<string | null> {
    // A tap on Join is the gesture that lets the phone play sound.
    phoneAudio.unlock();
    setNotice(null);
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

  return {
    view,
    room,
    round,
    reveal,
    revealSeed,
    assignment,
    result,
    bonus,
    ended,
    notice,
    join,
    answer,
    leave: resetToJoin,
  };
}
