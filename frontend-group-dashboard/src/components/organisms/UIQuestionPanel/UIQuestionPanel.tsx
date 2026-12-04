import { useEffect, useState } from "react";
import type { RoundView } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { useEntrance } from "@quiz/ui";
import "./UIQuestionPanel.scss";

export interface UIQuestionPanelProps {
  round: RoundView;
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

/** Large question for the projector. Options are shown without any correct-answer marker. */
export function UIQuestionPanel({ round }: UIQuestionPanelProps) {
  const secondsLeft = useCountdown(round);
  // The same effect as the player's screen, since both use the round's deadline as the seed.
  const entrance = useEntrance(round.deadlineMs);
  return (
    <section className="ui-question-panel">
      <p className="ui-question-panel__progress">
        {round.roundNumber} / {round.totalRounds}
      </p>
      <h2 className="ui-question-panel__text">{round.text}</h2>
      <p className="ui-question-panel__timer">{round.paused ? copy.host.paused : secondsLeft}</p>
      {round.options ? (
        <ul className="ui-question-panel__options">
          {round.options.map((option, index) => (
            <li key={option} {...entrance.forItem(index)}>
              {option}
            </li>
          ))}
        </ul>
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
