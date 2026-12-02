import { useEffect, useState, type FormEvent } from "react";
import type { RoundView } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import "./QuestionScreen.scss";

export interface QuestionScreenProps {
  round: RoundView;
  onAnswer: (value: string | number) => Promise<string | null>;
}

/** Seconds left on the server clock, using the offset taken when the round arrives. */
function useCountdown(round: RoundView): number {
  const [secondsLeft, setSecondsLeft] = useState(round.timeLimitSeconds);
  useEffect(() => {
    const offset = round.serverNowMs - Date.now();
    const tick = () => {
      setSecondsLeft(Math.max(0, Math.ceil((round.deadlineMs - (Date.now() + offset)) / 1000)));
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [round.deadlineMs, round.serverNowMs]);
  return secondsLeft;
}

export function QuestionScreen({ round, onAnswer }: QuestionScreenProps) {
  const secondsLeft = useCountdown(round);
  const [locked, setLocked] = useState(false);
  const [numberText, setNumberText] = useState("");

  async function submit(value: string | number) {
    const error = await onAnswer(value);
    if (error === null) {
      setLocked(true);
    }
  }

  function handleNumberSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = Number(numberText);
    if (numberText.trim() !== "" && Number.isFinite(parsed)) {
      void submit(parsed);
    }
  }

  return (
    <main className="question-screen">
      <p className="question-screen__progress">
        {round.roundNumber} / {round.totalRounds}
      </p>
      <p className="question-screen__timer" aria-live="polite">
        {secondsLeft} {copy.game.secondsLeft}
      </p>
      <h1 className="question-screen__text">{round.text}</h1>

      {locked ? (
        <p className="question-screen__locked">{copy.game.answerLocked}</p>
      ) : round.kind === "numeric" ? (
        <form className="question-screen__number" onSubmit={handleNumberSubmit}>
          <label className="question-screen__label">
            {copy.game.numberLabel}
            <input
              className="question-screen__input"
              inputMode="decimal"
              value={numberText}
              onChange={(event) => setNumberText(event.target.value)}
            />
          </label>
          <button className="question-screen__submit" type="submit" disabled={secondsLeft === 0}>
            {copy.game.submit}
          </button>
        </form>
      ) : (
        <ul className="question-screen__options">
          {(round.options ?? []).map((option) => (
            <li key={option}>
              <button
                className="question-screen__option"
                type="button"
                disabled={secondsLeft === 0}
                onClick={() => void submit(option)}
              >
                {option}
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
