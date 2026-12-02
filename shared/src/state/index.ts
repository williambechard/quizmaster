// Room state as sent to clients. Never contains tokens or token hashes.

export type RoomPhase = "lobby" | "started" | "closed";

export interface PlayerView {
  id: string;
  displayName: string;
  teamId: number;
  joinedAt: string;
  connected: boolean;
}

export interface TeamView {
  id: number;
  name: string;
  colorToken: string;
  memberCount: number;
}

export interface RoomState {
  roomCode: string;
  phase: RoomPhase;
  version: number;
  maxPlayers: number;
  teams: TeamView[];
  players: PlayerView[];
}
