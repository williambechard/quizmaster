import "@quiz/ui/styles";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import type { CSSProperties } from "react";
import type { RoundView } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { TimerDisk, useEntrance, useRoundClock, useSecondsUntil } from "@quiz/ui";
import { phoneAudio } from "../../lib/audio";
import { UIAnswerTime } from "../../components/molecules/UIAnswerTime/UIAnswerTime";
import "./QuestionScreen.scss";

/** The delay of an entrance, in ms, from the style that useEntrance returns for an item. */
function entranceDelayMs(style: CSSProperties | undefined): number {
  const value = (style as Record<string, string | undefined> | undefined)?.["--entrance-delay"];
  return value ? Number.parseInt(value, 10) || 0 : 0;
}

export interface QuestionScreenProps {
  round: RoundView;
  onAnswer: (value: string | number) => Promise<string | null>;
}

/** Question text size, in rem: the normal size, the smallest it may shrink to, and each step down. */
const QUESTION_MAX_REM = 1.5;
const QUESTION_MIN_REM = 1;
const QUESTION_STEP_REM = 0.0625;

/**
 * Shrinks the question text step by step until the whole question fits on the screen without
 * scrolling, so the answers never sit below the fold. Long questions get smaller text, and the
 * smallest size is the limit.
 */
function fitQuestionText(text: HTMLElement): void {
  let size = QUESTION_MAX_REM;
  text.style.fontSize = `${size}rem`;
  while (document.documentElement.scrollHeight > window.innerHeight && size > QUESTION_MIN_REM) {
    size = Math.max(QUESTION_MIN_REM, size - QUESTION_STEP_REM);
    text.style.fontSize = `${size}rem`;
  }
}

/** A padlock, drawn large over the chosen answer. */
function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="question-screen__lock-icon" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

export function QuestionScreen({ round, onAnswer }: QuestionScreenProps) {
  const { secondsLeft, fraction } = useRoundClock(round);
  // Answers are closed when time is up or the host has paused the round.
  // Before the question appears, the lead-in countdown shows. Until the answer window opens (after
  // the question has typed out), the question shows with its answers disabled.
  const readySeconds = useSecondsUntil(round.questionShownAtMs, round.serverNowMs);
  const leadIn = readySeconds > 0;
  const answersOpenIn = useSecondsUntil(round.answersOpenAtMs, round.serverNowMs);
  // Same seed as the projector, so both screens show the same entrance for this question.
  const entrance = useEntrance(round.deadlineMs);
  const [locked, setLocked] = useState(false);
  // The answer that was locked in. It keeps its place on screen under the padlock.
  const [chosen, setChosen] = useState<string | number | null>(null);
  // How long after the answers opened the answer was locked in, in ms (shown in the speed circle).
  const [answerMs, setAnswerMs] = useState<number | null>(null);
  // When this round arrived on this phone, so the server's time can be followed forward from it.
  const arrivedAt = useRef(0);
  useEffect(() => {
    arrivedAt.current = performance.now();
  }, [round.serverNowMs, round.deadlineMs]);
  const [numberText, setNumberText] = useState("");
  const closed = secondsLeft === 0 || round.paused || leadIn || answersOpenIn > 0 || locked;

  // Refit the question whenever it changes, when the lead-in ends, and when the window resizes.
  const questionRef = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const fit = () => {
      if (questionRef.current) {
        fitQuestionText(questionRef.current);
      }
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [round.text, round.kind, leadIn]);

  async function submit(value: string | number, tappedAt: number) {
    // The tap time (from the tap event), on the server's clock, before the server replies.
    const tappedMs = Math.max(
      0,
      round.serverNowMs + (tappedAt - arrivedAt.current) - round.answersOpenAtMs,
    );
    const error = await onAnswer(value);
    if (error === null) {
      phoneAudio.playSfx("lockIn");
      setChosen(value);
      setAnswerMs(tappedMs);
      setLocked(true);
      // The speed circle swooshes in as it pops up (after the padlock settles).
      setTimeout(() => phoneAudio.playSfx("swoosh"), 300);
    }
  }

  // The answers swoosh in as they appear: odd questions swoop, even ones swoosh. Each answer plays
  // it as its entrance starts.
  const answerCount = round.options?.length ?? 1;
  const entranceDelays = Array.from({ length: answerCount }, (_, index) =>
    entranceDelayMs(entrance.forItem(index).style),
  ).join(",");
  useEffect(() => {
    if (leadIn) {
      return undefined;
    }
    const key = round.roundNumber % 2 === 1 ? "swoop" : "swoosh";
    const timers = entranceDelays
      .split(",")
      .map((delay) => setTimeout(() => phoneAudio.playSfx(key), Number(delay)));
    return () => timers.forEach((timer) => clearTimeout(timer));
  }, [leadIn, round.roundNumber, entranceDelays]);

  // Each change of the countdown number ticks, while the answers are in play.
  const lastSeconds = useRef<number | null>(null);
  const shownSeconds = leadIn ? readySeconds : secondsLeft;
  const ticking = !round.paused && !locked;
  useEffect(() => {
    const previous = lastSeconds.current;
    lastSeconds.current = shownSeconds;
    if (previous === null || previous === shownSeconds) {
      return;
    }
    if (ticking && shownSeconds > 0) {
      phoneAudio.playSfx("tick");
    }
  }, [shownSeconds, ticking]);

  function handleNumberSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked) {
      return;
    }
    const parsed = Number(numberText);
    if (numberText.trim() !== "" && Number.isFinite(parsed)) {
      void submit(parsed, event.timeStamp);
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
      <div
        className={`question-screen__timer${locked ? " question-screen__timer--hidden" : ""}`}
        aria-live="polite"
        aria-hidden={locked}
      >
        <TimerDisk secondsLeft={secondsLeft} fraction={fraction} paused={round.paused} />
        {round.paused ? (
          <span className="question-screen__timer-label">{copy.game.paused}</span>
        ) : null}
      </div>
      <h1 className="question-screen__text" ref={questionRef}>
        {round.text}
      </h1>

      {round.kind === "numeric" ? (
        <form
          className={`question-screen__number${locked ? " question-screen__number--locked" : ""}`}
          onSubmit={handleNumberSubmit}
        >
          <label
            className={`question-screen__label ${entrance.forItem(0).className}`}
            style={entrance.forItem(0).style}
          >
            {copy.game.numberLabel}
            <span className="question-screen__field">
              <input
                className="question-screen__input"
                inputMode="decimal"
                value={numberText}
                disabled={closed}
                onChange={(event) => setNumberText(event.target.value)}
              />
              {locked ? (
                <span className="question-screen__lock">
                  <LockIcon />
                </span>
              ) : null}
              {locked && answerMs !== null ? <UIAnswerTime ms={answerMs} /> : null}
            </span>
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
          {(round.options ?? []).map((option, index) => {
            const isChosen = locked && chosen === option;
            return (
              <li
                key={option}
                className={`question-screen__slot ${entrance.forItem(index).className}`}
                style={entrance.forItem(index).style}
              >
                <button
                  className={`question-screen__option${isChosen ? " question-screen__option--chosen" : ""}`}
                  type="button"
                  disabled={closed}
                  onClick={(event) => void submit(option, event.timeStamp)}
                >
                  {option}
                </button>
                {isChosen ? (
                  <span className="question-screen__lock">
                    <LockIcon />
                  </span>
                ) : null}
                {isChosen && answerMs !== null ? <UIAnswerTime ms={answerMs} /> : null}
              </li>
            );
          })}
        </ul>
      )}

      {locked ? (
        <div className="question-screen__locked-in" role="status">
          {copy.game.lockedIn}
        </div>
      ) : null}
    </main>
  );
}
