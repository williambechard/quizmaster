import { useEffect, useState, type FormEvent } from "react";
import copy from "@quiz/data/copy.config.json";
import {
  createRoom,
  listQuestionSets,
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
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    void listQuestionSets().then((loaded) => {
      setSets(loaded);
      setSetId((current) => current || loaded[0]?.id || "");
    });
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    const outcome = await createRoom(rounds, timeLimitSeconds, setId);
    setSubmitting(false);
    if (outcome.ok) {
      onCreated(outcome.room);
    } else {
      setError(copy.host.createError);
    }
  }

  return (
    <main className="create-room-screen">
      <h1 className="create-room-screen__title">{copy.host.createTitle}</h1>
      <form className="create-room-screen__form" onSubmit={handleSubmit}>
        <label className="create-room-screen__label">
          {copy.host.chooseSet}
          <select
            className="create-room-screen__input"
            value={setId}
            onChange={(event) => setSetId(event.target.value)}
          >
            {sets.map((set) => (
              <option key={set.id} value={set.id}>
                {set.title} ({set.questionCount})
              </option>
            ))}
          </select>
        </label>
        <label className="create-room-screen__label">
          {copy.host.roundsLabel}
          <input
            className="create-room-screen__input"
            type="number"
            min={1}
            max={50}
            value={rounds}
            onChange={(event) => setRounds(Number(event.target.value))}
          />
        </label>
        <label className="create-room-screen__label">
          {copy.host.timeLabel}
          <input
            className="create-room-screen__input"
            type="number"
            min={5}
            max={120}
            value={timeLimitSeconds}
            onChange={(event) => setTimeLimitSeconds(Number(event.target.value))}
          />
        </label>
        <button
          className="create-room-screen__submit"
          type="submit"
          disabled={submitting || setId === ""}
        >
          {copy.host.createSubmit}
        </button>
        {error ? (
          <p className="create-room-screen__error" role="alert">
            {error}
          </p>
        ) : null}
      </form>
    </main>
  );
}
