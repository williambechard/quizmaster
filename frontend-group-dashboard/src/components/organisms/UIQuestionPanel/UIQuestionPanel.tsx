import { useEffect, useState } from "react";
import type { RevealView, RoundView } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { useEntrance, useSecondsUntil } from "@quiz/ui";
import { UIAnswerOption } from "../../molecules/UIAnswerOption/UIAnswerOption";
import "./UIQuestionPanel.scss";

export interface UIQuestionPanelProps {
  round: RoundView;
  /** Set when the round is revealed. The options then show the correct answer and each share. */
  reveal?: RevealView | null;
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

/**
 * The question on the projector. When the round ends, the same panel marks the answers: the
 * correct option turns green, and each option fills by the share of players who chose it. A
 * numeric question shows the correct number.
 */
export function UIQuestionPanel({ round, reveal = null }: UIQuestionPanelProps) {
  const secondsLeft = useCountdown(round);
  // The same effect as the player's screen, since both use the round's deadline as the seed.
  const entrance = useEntrance(round.deadlineMs);
  const revealed = reveal !== null;
  // Before the answer window opens, the question shows with a countdown and no answers.
  const readySeconds = useSecondsUntil(round.answersOpenAtMs, round.serverNowMs);
  const leadIn = readySeconds > 0 && !revealed;
  const answerTotal = reveal
    ? Object.values(reveal.answerCounts).reduce((sum, count) => sum + count, 0)
    : 0;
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
    <section className="ui-question-panel">
      <p className="ui-question-panel__progress">
        {round.roundNumber} / {round.totalRounds}
      </p>
      <h2 className="ui-question-panel__text">{round.text}</h2>
      {/* Kept in the layout on reveal (hidden, not removed), so the answers do not jump. */}
      <p
        className={`ui-question-panel__timer${revealed ? " ui-question-panel__timer--hidden" : ""}`}
        aria-hidden={revealed}
      >
        {round.paused ? copy.host.paused : secondsLeft}
      </p>
      {round.options ? (
        <ul className="ui-question-panel__options">
          {round.options.map((option, index) => {
            const count = reveal?.answerCounts[option] ?? 0;
            return (
              <UIAnswerOption
                key={option}
                label={option}
                revealed={revealed}
                correct={revealed && String(reveal.correctAnswer) === option}
                share={answerTotal === 0 ? 0 : count / answerTotal}
                entrance={entrance.forItem(index)}
              />
            );
          })}
        </ul>
      ) : revealed ? (
        <p
          className={`ui-question-panel__correct-number ${entrance.forItem(0).className}`}
          style={entrance.forItem(0).style}
        >
          {String(reveal.correctAnswer)}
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
