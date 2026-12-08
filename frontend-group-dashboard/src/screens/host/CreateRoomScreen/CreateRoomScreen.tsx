import { useEffect, useState } from "react";
import { Alert, Button, Card, Form, InputNumber, Select, Typography } from "antd";
import copy from "@quiz/data/copy.config.json";
import {
  createRoom,
  listQuestionSets,
  maxRoundsFor,
  type CreatedRoom,
  type QuestionSetSummary,
} from "../../../services/roomApi";
import "./CreateRoomScreen.scss";

export interface CreateRoomScreenProps {
  onCreated: (room: CreatedRoom) => void;
}

export function CreateRoomScreen({ onCreated }: CreateRoomScreenProps) {
  const [rounds, setRounds] = useState(10);
  const [timeLimitSeconds, setTimeLimitSeconds] = useState(20);
  const [sets, setSets] = useState<QuestionSetSummary[]>([]);
  const [setId, setSetId] = useState("");
  const maxRounds = maxRoundsFor(sets, setId);
  // Rounds can't exceed the chosen set's question count, so the value shown is the one submitted.
  const roundsValue = Math.min(rounds, maxRounds);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    void listQuestionSets().then((loaded) => {
      setSets(loaded);
      setSetId((current) => current || loaded[0]?.id || "");
    });
  }, []);

  async function handleSubmit() {
    setSubmitting(true);
    const outcome = await createRoom(roundsValue, timeLimitSeconds, setId);
    setSubmitting(false);
    if (outcome.ok) {
      onCreated(outcome.room);
    } else {
      setError(copy.host.createError);
    }
  }

  return (
    <main className="create-room-screen">
      <Card className="create-room-screen__card">
        <Typography.Title level={2} className="create-room-screen__title">
          {copy.host.createTitle}
        </Typography.Title>
        <Form layout="vertical" onFinish={() => void handleSubmit()}>
          <Form.Item label={copy.host.chooseSet}>
            <Select
              aria-label={copy.host.chooseSet}
              value={setId || undefined}
              onChange={(value: string) => setSetId(value)}
              options={sets.map((set) => ({
                value: set.id,
                label: `${set.title} (${set.questionCount})`,
              }))}
            />
          </Form.Item>
          <Form.Item label={copy.host.roundsLabel}>
            <InputNumber
              aria-label={copy.host.roundsLabel}
              min={1}
              max={maxRounds}
              value={roundsValue}
              onChange={(value) => setRounds(value ?? 1)}
              className="create-room-screen__number"
            />
          </Form.Item>
          <Form.Item label={copy.host.timeLabel}>
            <InputNumber
              aria-label={copy.host.timeLabel}
              min={5}
              max={120}
              value={timeLimitSeconds}
              onChange={(value) => setTimeLimitSeconds(value ?? 5)}
              className="create-room-screen__number"
            />
          </Form.Item>
          <Button
            type="primary"
            size="large"
            htmlType="submit"
            block
            loading={submitting}
            disabled={setId === ""}
          >
            {copy.host.createSubmit}
          </Button>
        </Form>
        {error ? (
          <Alert
            type="error"
            showIcon
            title={error}
            role="alert"
            className="create-room-screen__error"
          />
        ) : null}
      </Card>
    </main>
  );
}
