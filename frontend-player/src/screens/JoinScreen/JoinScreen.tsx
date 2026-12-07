import { useState, type FormEvent } from "react";
import copy from "@quiz/data/copy.config.json";
import "./JoinScreen.scss";

export interface JoinScreenProps {
  initialCode: string;
  /** Error code shown above the form, such as "seat_removed". */
  notice?: string | null;
  onJoin: (roomCode: string, displayName: string) => Promise<string | null>;
}

export function JoinScreen({ initialCode, notice = null, onJoin }: JoinScreenProps) {
  const [roomCode, setRoomCode] = useState(initialCode.toUpperCase());
  const [displayName, setDisplayName] = useState("");
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    const error = await onJoin(roomCode.trim().toUpperCase(), displayName.trim());
    setErrorKey(error);
    setSubmitting(false);
  }

  const errorText = errorKey
    ? ((copy.player.errors as Record<string, string>)[errorKey] ??
      copy.player.errors.invalid_payload)
    : null;

  return (
    <main className="join-screen">
      <h1 className="join-screen__title">{copy.player.joinTitle}</h1>
      <form className="join-screen__form" onSubmit={handleSubmit}>
        <label className="join-screen__label">
          {copy.player.roomCodeLabel}
          <input
            className="join-screen__input"
            name="roomCode"
            autoComplete="off"
            maxLength={6}
            value={roomCode}
            onChange={(event) => setRoomCode(event.target.value)}
          />
        </label>
        <label className="join-screen__label">
          {copy.player.nameLabel}{" "}
          <span className="join-screen__name-note">
            <span className="join-screen__name-warning">{copy.player.nameNoteWarning}</span>
            {" - "}
            <span className="join-screen__name-reason">{copy.player.nameNoteReason}</span>
          </span>
          <input
            className="join-screen__input"
            name="displayName"
            autoComplete="nickname"
            maxLength={40}
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
          />
        </label>
        <button className="join-screen__submit" type="submit" disabled={submitting}>
          {copy.player.joinTitle}
        </button>
        {notice ? (
          <p className="join-screen__error" role="status">
            {(copy.player.errors as Record<string, string>)[notice]}
          </p>
        ) : null}
        {errorText ? (
          <p className="join-screen__error" role="alert">
            {errorText}
          </p>
        ) : null}
      </form>
    </main>
  );
}
