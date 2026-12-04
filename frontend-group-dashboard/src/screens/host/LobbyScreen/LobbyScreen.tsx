import { useEffect, useState } from "react";
import { Alert, Button, Typography } from "antd";
import copy from "@quiz/data/copy.config.json";
import { useHostRoom } from "../../../hooks/useHostRoom";
import { UIPlayerRow } from "../../../components/molecules/UIPlayerRow/UIPlayerRow";
import { UIRoomCodeCard } from "../../../components/molecules/UIRoomCodeCard/UIRoomCodeCard";
import { UIHostControls } from "../../../components/molecules/UIHostControls/UIHostControls";
import { joinUrl, projectorUrl } from "../../../services/roomApi";
import { onReady, sendHello } from "../../../lib/projectorSignal";
import { useFeedback } from "../../../hooks/useFeedback";
import "./LobbyScreen.scss";

export interface LobbyScreenProps {
  roomCode: string;
  hostToken: string | null;
  /** Called once when the game ends, so the host can go back to create a new room. */
  onGameEnded?: () => void;
}

/**
 * The host's page: lobby, player list, start, and controls. The questions show on the projector
 * window, which the host opens from here.
 */
export function LobbyScreen({ roomCode, hostToken, onGameEnded }: LobbyScreenProps) {
  const host = useHostRoom(roomCode, hostToken);
  const feedback = useFeedback();
  const room = host.room;
  const teamNames = new Map((room?.teams ?? []).map((team) => [team.id, team.name]));
  const [projectorOpened, setProjectorOpened] = useState(false);
  const [projectorReady, setProjectorReady] = useState(false);
  // A projector on another device cannot signal this window, so the host may start without it.
  const [startAnyway, setStartAnyway] = useState(false);
  const started = room?.phase === "started";

  useEffect(() => {
    if (host.ended) {
      onGameEnded?.();
    }
  }, [host.ended, onGameEnded]);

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

  // While a projector is opened but not ready, keep asking. A single message can be missed if
  // the projector tab is still loading.
  useEffect(() => {
    if (!projectorOpened || projectorReady) {
      return undefined;
    }
    const timer = setInterval(() => sendHello(roomCode), 1000);
    return () => clearInterval(timer);
  }, [projectorOpened, projectorReady, roomCode]);

  // With a projector open, start waits until it reports ready. Without one, start is allowed.
  const waitingForProjector = projectorOpened && !projectorReady && !startAnyway;
  const canStart =
    room !== null && room.phase === "lobby" && room.players.length > 0 && !waitingForProjector;

  // Every host action reports what happened, as a notice (plan 010).
  async function handleStart() {
    const error = await host.start();
    if (error) {
      feedback.notify("error", `${copy.host.startFailed}: ${error}`);
    } else {
      feedback.notify("success", copy.host.startedNotice);
    }
  }

  async function handleControl(action: "next" | "pause" | "resume" | "end") {
    const error = await host.control(action);
    const done = copy.host.actionDone[action];
    if (error) {
      feedback.notify("error", `${copy.host.actionFailed}: ${error}`);
    } else {
      feedback.notify("success", done);
    }
  }

  async function handleRemove(playerId: string) {
    const error = await host.removeSeat(playerId);
    if (error) {
      feedback.notify("error", `${copy.host.removeFailed}: ${error}`);
    } else {
      feedback.notify("success", copy.host.removedNotice);
    }
  }

  function openProjector() {
    setProjectorOpened(true);
    window.open(projectorUrl(roomCode, hostToken), "_blank", "noopener");
    sendHello(roomCode);
  }

  return (
    <main className="lobby-screen">
      <Typography.Title level={2} className="lobby-screen__title">
        {copy.host.lobbyTitle}
      </Typography.Title>

      {started ? (
        <section className="lobby-screen__game">
          <Typography.Paragraph type="secondary">{copy.host.projectorNote}</Typography.Paragraph>
          <UIHostControls
            paused={host.round?.paused ?? false}
            ended={host.ended !== null}
            onAction={(action) => void handleControl(action)}
          />
        </section>
      ) : (
        <div className="lobby-screen__layout">
          <UIRoomCodeCard roomCode={roomCode} joinUrl={joinUrl(`/join/${roomCode}`)} />
          <section className="lobby-screen__players">
            <Typography.Text type="secondary">
              {room ? `${room.players.length} / ${room.maxPlayers}` : ""}
            </Typography.Text>
            {room && room.players.length === 0 ? (
              <Typography.Paragraph type="secondary">{copy.host.emptyLobby}</Typography.Paragraph>
            ) : null}
            <ul className="lobby-screen__list">
              {(room?.players ?? []).map((player) => (
                <UIPlayerRow
                  key={player.id}
                  displayName={player.displayName}
                  teamName={teamNames.get(player.teamId) ?? ""}
                  joinedAt={player.joinedAt}
                  connected={player.connected}
                  onRemove={() => void handleRemove(player.id)}
                />
              ))}
            </ul>

            <div className="lobby-screen__actions">
              <Button onClick={openProjector}>{copy.host.projectorButton}</Button>
              <Button
                type="primary"
                size="large"
                disabled={!canStart}
                onClick={() => void handleStart()}
              >
                {copy.host.startButton}
              </Button>
            </div>

            {waitingForProjector ? (
              <Alert
                type="info"
                showIcon
                title={copy.host.projectorLoading}
                action={
                  <Button size="small" onClick={() => setStartAnyway(true)}>
                    {copy.host.projectorStartAnyway}
                  </Button>
                }
              />
            ) : null}
          </section>
        </div>
      )}

      {host.error ? <Alert type="error" showIcon title={host.error} role="alert" /> : null}
    </main>
  );
}
