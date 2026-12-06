import type { RoomState } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import "./WaitingScreen.scss";

export interface WaitingScreenProps {
  room: RoomState | null;
}

/** Waiting in the lobby. Teams are not shown until the host starts the game (see TeamRevealScreen). */
export function WaitingScreen({ room }: WaitingScreenProps) {
  const started = room?.phase === "started";

  return (
    <main className="waiting-screen">
      <h1 className="waiting-screen__title">{copy.player.waitingTitle}</h1>
      <p className="waiting-screen__body">
        {started ? "The game has started." : copy.player.waitingBody}
      </p>
      <p className="waiting-screen__count">
        {room ? `${room.players.length} / ${room.maxPlayers}` : ""}
      </p>
    </main>
  );
}
