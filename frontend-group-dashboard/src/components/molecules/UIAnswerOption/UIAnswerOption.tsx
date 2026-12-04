import type { CSSProperties } from "react";
import "./UIAnswerOption.scss";

export interface UIAnswerOptionProps {
  label: string;
  /** Whether the round has been revealed. Before that, the option has no fill and no green. */
  revealed: boolean;
  correct: boolean;
  /** Share of all answers that chose this option, from 0 to 1. Drawn as a fill on reveal. */
  share: number;
  /** Entrance class and style, from useEntrance. */
  entrance: { className: string; style: CSSProperties };
}

/** One answer on the projector. On reveal the correct one turns green, and each one fills by its share. */
export function UIAnswerOption({ label, revealed, correct, share, entrance }: UIAnswerOptionProps) {
  const classes = [
    "ui-answer-option",
    entrance.className,
    revealed && correct ? "ui-answer-option--correct" : "",
    revealed && !correct ? "ui-answer-option--incorrect" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const fillStyle = revealed ? ({ "--fill-scale": String(share) } as CSSProperties) : undefined;
  return (
    <li className={classes} style={entrance.style}>
      <span className="ui-answer-option__fill" style={fillStyle} aria-hidden="true" />
      <span className="ui-answer-option__label">{label}</span>
    </li>
  );
}
