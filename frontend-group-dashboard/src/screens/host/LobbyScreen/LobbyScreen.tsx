import { useEffect, useRef, useState } from "react";
import { Alert, Button, Form, InputNumber, Select, Space, Typography } from "antd";
import type { RoomSettings } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { useHostRoom } from "../../../hooks/useHostRoom";
import { UIPlayerRow } from "../../../components/molecules/UIPlayerRow/UIPlayerRow";
import { UIRoomCodeCard } from "../../../components/molecules/UIRoomCodeCard/UIRoomCodeCard";
import { UIHostControls } from "../../../components/molecules/UIHostControls/UIHostControls";
import {
  joinUrl,
  listQuestionSets,
  maxRoundsFor,
  projectorUrl,
  type QuestionSetSummary,
} from "../../../services/roomApi";
import { onReady, sendHello } from "../../../lib/projectorSignal";
import { useFeedback } from "../../../hooks/useFeedback";
import "./LobbyScreen.scss";

export interface LobbyScreenProps {
  roomCode: string;
  hostToken: string | null;
  /** Opens the create-room page, so the host can make a new, empty room. */
  onNewRoom?: () => void;
}

/**
 * The host's page: lobby, player list, start, and controls. The questions show on the projector
 * window, which the host opens from here.
 */
export function LobbyScreen({ roomCode, hostToken, onNewRoom }: LobbyScreenProps) {
  const host = useHostRoom(roomCode, hostToken);
  const feedback = useFeedback();
  const room = host.room;
  const teamNames = new Map((room?.teams ?? []).map((team) => [team.id, team.name]));
  const [projectorOpened, setProjectorOpened] = useState(false);
  const [projectorReady, setProjectorReady] = useState(false);
  // Start was pressed before the projector was ready, so the game starts once it is.
  const startWhenReady = useRef(false);
  const projectorWindow = useRef<Window | null>(null);
  // A projector on another device cannot signal this window, so the host may start without it.
  const [startAnyway, setStartAnyway] = useState(false);
  const started = room?.phase === "started";
  // Question sets for the game-over form. The form starts from the room's current settings.
  const [sets, setSets] = useState<QuestionSetSummary[]>([]);
  const [nextSettings, setNextSettings] = useState<RoomSettings | null>(null);
  const currentSettings: RoomSettings | null = nextSettings ?? room?.settings ?? null;
  // Rounds can't exceed the chosen set's question count. The settings that get submitted use the cap.
  const maxRounds = maxRoundsFor(sets, currentSettings?.setId ?? "");
  const readySettings: RoomSettings | null = currentSettings
    ? { ...currentSettings, rounds: Math.min(currentSettings.rounds, maxRounds) }
    : null;
  const gameEnded = host.ended !== null;

  useEffect(() => {
    if (gameEnded) {
      void listQuestionSets().then(setSets);
    }
  }, [gameEnded]);

  // If the projector window was closed, it is no longer open or ready.
  useEffect(() => {
    if (!projectorOpened) {
      return undefined;
    }
    const timer = setInterval(() => {
      if (projectorWindow.current?.closed) {
        projectorWindow.current = null;
        setProjectorOpened(false);
        setProjectorReady(false);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [projectorOpened]);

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
  async function startGame() {
    const error = await host.start();
    if (error) {
      feedback.notify("error", `${copy.host.startFailed}: ${error}`);
    } else {
      feedback.notify("success", copy.host.startedNotice);
    }
  }

  // Start opens the projector first when it is not ready, and starts once the projector reports
  // ready, so everyone sees the first question at the same time.
  function handleStart() {
    if (projectorReady || startAnyway) {
      void startGame();
      return;
    }
    if (!projectorOpened) {
      openProjector();
    }
    startWhenReady.current = true;
  }

  // Start the game as soon as the projector reports ready, if Start was pressed while it loaded.
  // Only the projector becoming ready matters here. startGame reads the latest values when it runs.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (projectorReady && startWhenReady.current) {
      startWhenReady.current = false;
      void startGame();
    }
  }, [projectorReady]);

  async function handleControl(action: "next" | "pause" | "resume" | "end") {
    const error = await host.control(action);
    const done = copy.host.actionDone[action];
    if (error) {
      feedback.notify("error", `${copy.host.actionFailed}: ${error}`);
    } else {
      feedback.notify("success", done);
    }
  }

  // After a game ends, the same players can play again in this room with new settings, or the host
  // can make a new room.
  async function handlePlayAgain() {
    if (!readySettings) return;
    const error = await host.resetGame(readySettings);
    if (error) {
      feedback.notify("error", `${copy.host.actionFailed}: ${error}`);
    } else {
      setNextSettings(null);
      feedback.notify("success", copy.host.playAgainDone);
    }
  }

  function changeNextSettings(patch: Partial<RoomSettings>) {
    if (currentSettings) {
      setNextSettings({ ...currentSettings, ...patch });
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
    projectorWindow.current = window.open(projectorUrl(roomCode, hostToken), "_blank", "noopener");
    sendHello(roomCode);
  }

  return (
    <main className="lobby-screen">
      <Typography.Title level={2} className="lobby-screen__title">
        {copy.host.lobbyTitle}
      </Typography.Title>

      {started && host.ended ? (
        <section className="lobby-screen__game">
          <Typography.Paragraph type="secondary">{copy.host.gameOverNote}</Typography.Paragraph>
          {currentSettings ? (
            <Form layout="inline" className="lobby-screen__next-game">
              <Form.Item label={copy.host.chooseSet}>
                <Select
                  aria-label={copy.host.chooseSet}
                  value={currentSettings.setId}
                  onChange={(value: string) => changeNextSettings({ setId: value })}
                  options={sets.map((set) => ({
                    value: set.id,
                    label: `${set.title} (${set.questionCount})`,
                  }))}
                  className="lobby-screen__set-select"
                />
              </Form.Item>
              <Form.Item label={copy.host.roundsLabel}>
                <InputNumber
                  aria-label={copy.host.roundsLabel}
                  min={1}
                  max={maxRounds}
                  value={readySettings?.rounds ?? 1}
                  onChange={(value) => changeNextSettings({ rounds: value ?? 1 })}
                />
              </Form.Item>
              <Form.Item label={copy.host.timeLabel}>
                <InputNumber
                  aria-label={copy.host.timeLabel}
                  min={5}
                  max={120}
                  value={currentSettings.timeLimitSeconds}
                  onChange={(value) => changeNextSettings({ timeLimitSeconds: value ?? 5 })}
                />
              </Form.Item>
            </Form>
          ) : null}
          <Space wrap>
            <Button
              type="primary"
              size="large"
              disabled={!currentSettings}
              onClick={() => void handlePlayAgain()}
            >
              {copy.host.playAgainButton}
            </Button>
            <Button size="large" onClick={() => onNewRoom?.()}>
              {copy.host.newRoomButton}
            </Button>
          </Space>
        </section>
      ) : started ? (
        <section className="lobby-screen__game">
          <Typography.Paragraph type="secondary">{copy.host.projectorNote}</Typography.Paragraph>
          <UIHostControls
            paused={host.round?.paused ?? false}
            ended={false}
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
