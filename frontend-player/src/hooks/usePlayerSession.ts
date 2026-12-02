// Player session state: joining a room, resuming after a reload, and the live room state.
import { useEffect, useState } from "react";
import type { RoomState } from "@quiz/shared";
import {
  clearStoredSession,
  joinRoom,
  loadStoredSession,
  onRoomState,
  resumeRoom,
  storeSession,
} from "../services/roomSocket";

export type PlayerView =
  { status: "join" } | { status: "waiting"; roomCode: string; playerId: string; teamId: number };

export interface PlayerSession {
  view: PlayerView;
  room: RoomState | null;
  /** Returns an error code, or null when the join worked. */
  join(roomCode: string, displayName: string): Promise<string | null>;
}

export function usePlayerSession(): PlayerSession {
  const [view, setView] = useState<PlayerView>({ status: "join" });
  const [room, setRoom] = useState<RoomState | null>(null);

  useEffect(() => {
    const stored = loadStoredSession();
    if (stored) {
      void resumeRoom(stored).then((response) => {
        if (response.ok) {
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
    return onRoomState((state) => {
      setRoom((current) => (current && current.version > state.version ? current : state));
    });
  }, []);

  async function join(roomCode: string, displayName: string): Promise<string | null> {
    const response = await joinRoom(roomCode, displayName);
    if (!response.ok) {
      return response.error;
    }
    storeSession({ roomCode: response.roomCode, playerToken: response.playerToken });
    setView({
      status: "waiting",
      roomCode: response.roomCode,
      playerId: response.playerId,
      teamId: response.teamId,
    });
    return null;
  }

  return { view, room, join };
}
