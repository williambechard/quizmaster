import copy from "@quiz/data/copy.config.json";
import { useHostRoom } from "../../../hooks/useHostRoom";
import { UIPlayerRow } from "../../../components/molecules/UIPlayerRow/UIPlayerRow";
import { UIRoomCodeCard } from "../../../components/molecules/UIRoomCodeCard/UIRoomCodeCard";
import { joinUrl } from "../../../services/roomApi";
import "./LobbyScreen.scss";

export interface LobbyScreenProps {
  roomCode: string;
  hostToken: string | null;
}

export function LobbyScreen({ roomCode, hostToken }: LobbyScreenProps) {
  const host = useHostRoom(roomCode, hostToken);
  const room = host.room;
  const teamNames = new Map((room?.teams ?? []).map((team) => [team.id, team.name]));
  const canStart = room !== null && room.phase === "lobby" && room.players.length > 0;

  return (
    <main className="lobby-screen">
      <h1 className="lobby-screen__title">{copy.host.lobbyTitle}</h1>
      <div className="lobby-screen__layout">
        <UIRoomCodeCard roomCode={roomCode} joinUrl={joinUrl(`/join/${roomCode}`)} />
        <section className="lobby-screen__players">
          <p className="lobby-screen__count">
            {room ? `${room.players.length} / ${room.maxPlayers}` : ""}
          </p>
          {room && room.players.length === 0 ? (
            <p className="lobby-screen__empty">{copy.host.emptyLobby}</p>
          ) : null}
          <ul className="lobby-screen__list">
            {(room?.players ?? []).map((player) => (
              <UIPlayerRow
                key={player.id}
                displayName={player.displayName}
                teamName={teamNames.get(player.teamId) ?? ""}
                joinedAt={player.joinedAt}
                connected={player.connected}
                onRemove={() => void host.removeSeat(player.id)}
              />
            ))}
          </ul>
          <button
            className="lobby-screen__start"
            type="button"
            disabled={!canStart}
            onClick={() => void host.start()}
          >
            {copy.host.startButton}
          </button>
          {host.error ? (
            <p className="lobby-screen__error" role="alert">
              {host.error}
            </p>
          ) : null}
        </section>
      </div>
    </main>
  );
}
