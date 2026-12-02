import { useState, type FormEvent } from "react";
import copy from "@quiz/data/copy.config.json";
import { createRoom, type CreatedRoom } from "../../../services/roomApi";
import "./CreateRoomScreen.scss";

export interface CreateRoomScreenProps {
  onCreated: (room: CreatedRoom) => void;
}

export function CreateRoomScreen({ onCreated }: CreateRoomScreenProps) {
  const [rounds, setRounds] = useState(10);
  const [timeLimitSeconds, setTimeLimitSeconds] = useState(20);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    const outcome = await createRoom(rounds, timeLimitSeconds);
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
        <button className="create-room-screen__submit" type="submit" disabled={submitting}>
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
