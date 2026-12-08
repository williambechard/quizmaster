import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { RevealView, RoundView } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { TimerDisk, useEntrance, useRoundClock, useSecondsUntil } from "@quiz/ui";
import { projectorAudio } from "../../../lib/audio";
import { fitProjectorQuestion } from "../../../lib/projectorFit";
import { UIAnswerOption } from "../../molecules/UIAnswerOption/UIAnswerOption";
import "./UIQuestionPanel.scss";

export interface UIQuestionPanelProps {
  round: RoundView;
  /** Set when the round ends. The answers then flash, and the reveal lands on the correct one. */
  reveal?: RevealView | null;
  /** The correct answer has landed (see useRevealSequence). */
  landed?: boolean;
  /** The option lit right now, while the answers flash. */
  flashIndex?: number | null;
}

/**
 * How many characters of the question are typed out, from when it is shown until answers open.
 * The text types at an even pace over that window, on the server clock. A paused round stops.
 */
function useTypedCount(round: RoundView): number {
  const total = round.text.length;
  const [typed, setTyped] = useState(0);
  useEffect(() => {
    if (round.paused) {
      return undefined;
    }
    const offset = round.serverNowMs - Date.now();
    const start = round.questionShownAtMs;
    const end = round.answersOpenAtMs;
    const update = () => {
      if (end <= start) {
        setTyped(total);
        return;
      }
      const progress = (Date.now() + offset - start) / (end - start);
      setTyped(Math.max(0, Math.min(total, Math.floor(progress * total))));
    };
    update();
    const timer = setInterval(update, 30);
    return () => clearInterval(timer);
  }, [round.questionShownAtMs, round.answersOpenAtMs, round.serverNowMs, round.paused, total]);
  return typed;
}

/** The delay of an entrance, in ms, from the style that useEntrance returns for an item. */
function entranceDelayMs(style: CSSProperties | undefined): number {
  const value = (style as Record<string, string | undefined> | undefined)?.["--entrance-delay"];
  return value ? Number.parseInt(value, 10) || 0 : 0;
}

/**
 * The question on the projector. The question types out a letter at a time, and the answers appear
 * once it is complete. When the round ends, the options flash green one at a time, then land on
 * the correct one. The correct answer stays green, each option fills by the share of players who
 * chose it, and a numeric question shows the correct number. Before the landing a numeric question
 * shows a question mark.
 */
export function UIQuestionPanel({
  round,
  reveal = null,
  landed = false,
  flashIndex = null,
}: UIQuestionPanelProps) {
  const { secondsLeft, fraction } = useRoundClock(round);
  const panelRef = useRef<HTMLElement>(null);
  const hasReveal = reveal !== null;
  const typed = useTypedCount(round);
  const typedDone = hasReveal || typed >= round.text.length;
  // The same effect as the player's screen, since both use the round's deadline as the seed.
  const entrance = useEntrance(round.deadlineMs);
  // Before the answer window opens, the question shows with a countdown and no answers.
  const readySeconds = useSecondsUntil(round.questionShownAtMs, round.serverNowMs);
  const leadIn = readySeconds > 0 && !hasReveal;
  const answerTotal = reveal
    ? Object.values(reveal.answerCounts).reduce((sum, count) => sum + count, 0)
    : 0;

  // Each new letter typed out makes the type sound.
  const lastTyped = useRef(0);
  useEffect(() => {
    if (typed > lastTyped.current) {
      projectorAudio.playSfx("type");
    }
    lastTyped.current = typed;
  }, [typed]);

  // The answers swoosh in once the question is typed. Odd questions use the swoop sound, even ones
  // the swoosh. Each answer plays it as its entrance starts (the entrance's own delay).
  const answerCount = round.options?.length ?? 1;
  const entranceDelays = Array.from({ length: answerCount }, (_, index) =>
    entranceDelayMs(entrance.forItem(index).style),
  ).join(",");
  useEffect(() => {
    if (!typedDone || hasReveal) {
      return undefined;
    }
    const key = round.roundNumber % 2 === 1 ? "swoop" : "swoosh";
    const timers = entranceDelays
      .split(",")
      .map((delay) => setTimeout(() => projectorAudio.playSfx(key), Number(delay)));
    return () => timers.forEach((timer) => clearTimeout(timer));
  }, [typedDone, hasReveal, round.roundNumber, entranceDelays]);

  // Each change of the countdown number (the get-ready count, or the answer timer once it shows)
  // makes the timer tick. Silent while paused or after the answer is revealed.
  const lastSeconds = useRef<number | null>(null);
  const shownSeconds = leadIn ? readySeconds : secondsLeft;
  const timerShowing = leadIn || (typedDone && !hasReveal && !round.paused);
  useEffect(() => {
    const previous = lastSeconds.current;
    lastSeconds.current = shownSeconds;
    if (previous === null || previous === shownSeconds) {
      return;
    }
    if (timerShowing && shownSeconds > 0) {
      projectorAudio.playSfx("timerTick");
    }
  }, [shownSeconds, timerShowing]);

  // This panel re-renders as the question types out, and the parent does not, so the question is
  // refitted here too. Otherwise a question would keep the size it had while it was still short.
  useLayoutEffect(() => {
    const stage = panelRef.current?.closest<HTMLElement>(".projector-stage");
    if (stage) {
      fitProjectorQuestion(stage);
    }
  }, [typed, hasReveal, landed, reveal, round.text, round.options, leadIn]);

  if (leadIn) {
    // Before the first question: only the "get ready" label and the countdown.
    return (
      <section className="ui-question-panel ui-question-panel--lead-in">
        <p className="ui-question-panel__ready-label">{copy.projector.getReady}</p>
        <p className="ui-question-panel__ready">{readySeconds}</p>
      </section>
    );
  }
  return (
    <section className="ui-question-panel" ref={panelRef}>
      <p className="ui-question-panel__progress">
        {round.roundNumber} / {round.totalRounds}
      </p>
      <h2 className="ui-question-panel__text" aria-label={round.text}>
        {hasReveal ? round.text : round.text.slice(0, typed)}
      </h2>
      {/* Kept in the layout until the answers open (hidden, not removed), so nothing jumps. */}
      <div
        className={`ui-question-panel__timer${timerShowing ? "" : " ui-question-panel__timer--hidden"}`}
        aria-hidden={!timerShowing}
      >
        <div
          key={timerShowing ? "shown" : "hidden"}
          className={timerShowing ? "ui-question-panel__timer-reveal" : undefined}
        >
          <TimerDisk
            secondsLeft={secondsLeft}
            fraction={fraction}
            paused={round.paused}
            size="lg"
          />
        </div>
      </div>
      {!typedDone ? null : round.options ? (
        <ul className="ui-question-panel__options">
          {round.options.map((option, index) => {
            const count = reveal?.answerCounts[option] ?? 0;
            return (
              <UIAnswerOption
                key={option}
                label={option}
                revealed={landed}
                correct={landed && reveal !== null && String(reveal.correctAnswer) === option}
                flashing={flashIndex === index}
                share={answerTotal === 0 ? 0 : count / answerTotal}
                entrance={entrance.forItem(index)}
              />
            );
          })}
        </ul>
      ) : landed && reveal ? (
        <p
          className={`ui-question-panel__correct-number ${entrance.forItem(0).className}`}
          data-flight-source="correct"
          style={entrance.forItem(0).style}
        >
          {String(reveal.correctAnswer)}
        </p>
      ) : hasReveal ? (
        <p
          className={`ui-question-panel__mystery ${entrance.forItem(0).className}`}
          style={entrance.forItem(0).style}
        >
          ?
        </p>
      ) : (
        <p
          className={`ui-question-panel__prompt ${entrance.forItem(0).className}`}
          style={entrance.forItem(0).style}
        >
          {copy.projector.numericPrompt}
        </p>
      )}
    </section>
  );
}
