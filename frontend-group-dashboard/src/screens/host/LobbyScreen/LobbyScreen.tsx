import { useEffect, useState } from "react";
import copy from "@quiz/data/copy.config.json";
import { useHostRoom } from "../../../hooks/useHostRoom";
import { UIPlayerRow } from "../../../components/molecules/UIPlayerRow/UIPlayerRow";
import { UIRoomCodeCard } from "../../../components/molecules/UIRoomCodeCard/UIRoomCodeCard";
import { UIHostControls } from "../../../components/molecules/UIHostControls/UIHostControls";
import { joinUrl, projectorUrl } from "../../../services/roomApi";
import { onReady, sendHello } from "../../../lib/projectorSignal";
import "./LobbyScreen.scss";

export interface LobbyScreenProps {
  roomCode: string;
  hostToken: string | null;
}

/**
 * The host's page: lobby, player list, start, and controls. The questions show on the projector
 * window, which the host opens from here.
 */
export function LobbyScreen({ roomCode, hostToken }: LobbyScreenProps) {
  const host = useHostRoom(roomCode, hostToken);
  const room = host.room;
  const teamNames = new Map((room?.teams ?? []).map((team) => [team.id, team.name]));
  const [projectorOpened, setProjectorOpened] = useState(false);
  const [projectorReady, setProjectorReady] = useState(false);
  // A projector on another device cannot signal this window, so the host may start without it.
  const [startAnyway, setStartAnyway] = useState(false);
  const started = room?.phase === "started";

  // Warm the projector module so the projector window opens without a long download.
  useEffect(() => {
    void import("../../projector/ProjectorScreen/ProjectorScreen");
  }, []);

  // Listen for the projector's ready signal, and ask any open projector to answer.
  useEffect(() => {
    const stop = onReady(roomCode, () => setProjectorReady(true));
    sendHello(roomCode);
    return stop;
  }, [roomCode]);

  // With a projector open, start waits until it reports ready. Without one, start is allowed.
  const projectorBlocks = projectorOpened && !projectorReady && !startAnyway;
  const canStart =
    room !== null && room.phase === "lobby" && room.players.length > 0 && !projectorBlocks;

  function openProjector() {
    setProjectorOpened(true);
    window.open(projectorUrl(roomCode, hostToken), "_blank", "noopener");
    sendHello(roomCode);
  }

  return (
    <main className="lobby-screen">
      <h1 className="lobby-screen__title">{copy.host.lobbyTitle}</h1>

      {started ? (
        <section className="lobby-screen__game">
          <p className="lobby-screen__note">{copy.host.projectorNote}</p>
          <UIHostControls
            paused={host.round?.paused ?? false}
            ended={host.ended !== null}
            onAction={(action) => void host.control(action)}
          />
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
            <button type="button" className="lobby-screen__projector" onClick={openProjector}>
              {copy.host.projectorButton}
            </button>
            {projectorOpened && !projectorReady && !startAnyway ? (
              <>
                <p className="lobby-screen__loading" role="status">
                  {copy.host.projectorLoading}
                </p>
                <button
                  type="button"
                  className="lobby-screen__start-anyway"
                  onClick={() => setStartAnyway(true)}
                >
                  {copy.host.projectorStartAnyway}
                </button>
              </>
            ) : null}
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
    </main>
  );
}
