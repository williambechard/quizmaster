import type { RoomState } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { UITeamEmblem } from "@quiz/ui";
import "./WaitingScreen.scss";

export interface WaitingScreenProps {
  room: RoomState | null;
  teamId: number;
}

export function WaitingScreen({ room, teamId }: WaitingScreenProps) {
  const team = room?.teams.find((candidate) => candidate.id === teamId);
  const started = room?.phase === "started";

  return (
    <main className="waiting-screen">
      <h1 className="waiting-screen__title">{copy.player.waitingTitle}</h1>
      {team ? (
        <p className="waiting-screen__team" data-team={team.color}>
          <UITeamEmblem emblem={team.emblem} color={team.color} size="12rem" /> {team.name}
        </p>
      ) : null}
      <p className="waiting-screen__body">
        {started ? "The game has started." : copy.player.waitingBody}
      </p>
      <p className="waiting-screen__count">
        {room ? `${room.players.length} / ${room.maxPlayers}` : ""}
      </p>
    </main>
  );
}
