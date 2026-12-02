import { useState } from "react";
import type { BonusAnnouncement } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { useHostRoom } from "../../../hooks/useHostRoom";
import { UIPlayerRow } from "../../../components/molecules/UIPlayerRow/UIPlayerRow";
import { UIRoomCodeCard } from "../../../components/molecules/UIRoomCodeCard/UIRoomCodeCard";
import { UIHostControls } from "../../../components/molecules/UIHostControls/UIHostControls";
import { UIBonusTakeover } from "../../../components/organisms/UIBonusTakeover/UIBonusTakeover";
import { UIEndPanel } from "../../../components/organisms/UIEndPanel/UIEndPanel";
import { UIQuestionPanel } from "../../../components/organisms/UIQuestionPanel/UIQuestionPanel";
import { UIRevealPanel } from "../../../components/organisms/UIRevealPanel/UIRevealPanel";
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
  const started = room?.phase === "started";
  const [dismissedBonus, setDismissedBonus] = useState<BonusAnnouncement | null>(null);
  // A new bonus event opens the takeover. Only the dismissed event stays closed.
  const takeover = host.bonus && host.bonus !== dismissedBonus ? host.bonus : null;

  return (
    <main className="lobby-screen">
      <h1 className="lobby-screen__title">{copy.host.lobbyTitle}</h1>

      {started ? (
        <section className="lobby-screen__game">
          {host.round ? <UIQuestionPanel round={host.round} /> : null}
          {host.reveal ? <UIRevealPanel reveal={host.reveal} /> : null}
          {host.ended ? <UIEndPanel ended={host.ended} /> : null}
          {!host.ended ? (
            <UIHostControls
              paused={host.round?.paused ?? false}
              ended={host.ended !== null}
              onAction={(action) => void host.control(action)}
            />
          ) : null}
        </section>
      ) : (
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
          </section>
        </div>
      )}

      {host.error ? (
        <p className="lobby-screen__error" role="alert">
          {host.error}
        </p>
      ) : null}
      {takeover ? (
        <UIBonusTakeover bonus={takeover} onDone={() => setDismissedBonus(host.bonus)} />
      ) : null}
    </main>
  );
}
