import "./UIAnswerTime.scss";

export interface UIAnswerTimeProps {
  /** How long after the answers opened the player locked in, in milliseconds. */
  ms: number;
}

/** A small circle showing how quickly the answer was locked in, in seconds (for example 2.15s). */
export function UIAnswerTime({ ms }: UIAnswerTimeProps) {
  return (
    <span className="ui-answer-time" aria-label={`Answered in ${(ms / 1000).toFixed(2)} seconds`}>
      <svg viewBox="0 0 24 24" className="ui-answer-time__icon" aria-hidden="true">
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2.5 2.5M9 2h6" />
      </svg>
      <span className="ui-answer-time__value">{(ms / 1000).toFixed(2)}s</span>
    </span>
  );
}
