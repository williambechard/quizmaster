import "@quiz/ui/styles";
import { useEffect, useState, type FormEvent } from "react";
import type { RoundView } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { useEntrance, useSecondsUntil } from "@quiz/ui";
import "./QuestionScreen.scss";

export interface QuestionScreenProps {
  round: RoundView;
  onAnswer: (value: string | number) => Promise<string | null>;
}

/** Seconds left on the server clock, using the offset taken when the round arrives. */
function useCountdown(round: RoundView): number {
  const [secondsLeft, setSecondsLeft] = useState(round.timeLimitSeconds);
  useEffect(() => {
    // While paused the clock stands still. The next round:started carries the new deadline.
    if (round.paused) {
      return undefined;
    }
    const offset = round.serverNowMs - Date.now();
    const tick = () => {
      setSecondsLeft(Math.max(0, Math.ceil((round.deadlineMs - (Date.now() + offset)) / 1000)));
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [round.deadlineMs, round.serverNowMs, round.paused]);
  return secondsLeft;
}

export function QuestionScreen({ round, onAnswer }: QuestionScreenProps) {
  const secondsLeft = useCountdown(round);
  // Answers are closed when time is up or the host has paused the round.
  // Before the answer window opens, the question shows with a countdown and no answer controls.
  const readySeconds = useSecondsUntil(round.answersOpenAtMs, round.serverNowMs);
  const leadIn = readySeconds > 0;
  const closed = secondsLeft === 0 || round.paused || leadIn;
  // Same seed as the projector, so both screens show the same entrance for this question.
  const entrance = useEntrance(round.deadlineMs);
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

  if (leadIn) {
    // Before the first question: only the "get ready" label and the countdown.
    return (
      <main className="question-screen question-screen--lead-in">
        <p className="question-screen__ready-label">{copy.game.getReady}</p>
        <p className="question-screen__ready">{readySeconds}</p>
      </main>
    );
  }

  return (
    <main className="question-screen">
      <p className="question-screen__progress">
        {round.roundNumber} / {round.totalRounds}
      </p>
      <p className="question-screen__timer" aria-live="polite">
        {round.paused ? copy.game.paused : `${secondsLeft} ${copy.game.secondsLeft}`}
      </p>
      <h1 className="question-screen__text">{round.text}</h1>

      {locked ? (
        <p className="question-screen__locked">{copy.game.answerLocked}</p>
      ) : round.kind === "numeric" ? (
        <form className="question-screen__number" onSubmit={handleNumberSubmit}>
          <label
            className={`question-screen__label ${entrance.forItem(0).className}`}
            style={entrance.forItem(0).style}
          >
            {copy.game.numberLabel}
            <input
              className="question-screen__input"
              inputMode="decimal"
              value={numberText}
              onChange={(event) => setNumberText(event.target.value)}
            />
          </label>
          <button
            className={`question-screen__submit ${entrance.forItem(1).className}`}
            type="submit"
            disabled={closed}
            style={entrance.forItem(1).style}
          >
            {copy.game.submit}
          </button>
        </form>
      ) : (
        <ul className="question-screen__options">
          {(round.options ?? []).map((option, index) => (
            <li key={option} {...entrance.forItem(index)}>
              <button
                className="question-screen__option"
                type="button"
                disabled={closed}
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
