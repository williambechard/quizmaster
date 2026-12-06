import type { CSSProperties } from "react";
import "./UIAnswerOption.scss";

export interface UIAnswerOptionProps {
  label: string;
  /** True once the correct answer has landed. Before that, the option has no fill and no grey. */
  revealed: boolean;
  correct: boolean;
  /** Lit green during the flash, before the landing. */
  flashing: boolean;
  /** Share of all answers that chose this option, from 0 to 1. Drawn as a fill on reveal. */
  share: number;
  /** Entrance class and style, from useEntrance. */
  entrance: { className: string; style: CSSProperties };
}

/**
 * One answer on the projector. While the answers flash, one option at a time is lit green. On the
 * landing the correct one stays green, the wrong ones turn grey, and each option fills by its share.
 */
export function UIAnswerOption({
  label,
  revealed,
  correct,
  flashing,
  share,
  entrance,
}: UIAnswerOptionProps) {
  const classes = [
    "ui-answer-option",
    entrance.className,
    flashing ? "ui-answer-option--flash" : "",
    revealed && correct ? "ui-answer-option--correct" : "",
    revealed && !correct ? "ui-answer-option--incorrect" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const fillStyle = revealed ? ({ "--fill-scale": String(share) } as CSSProperties) : undefined;
  return (
    <li
      className={classes}
      style={entrance.style}
      data-flight-source={revealed && correct ? "correct" : undefined}
    >
      <span className="ui-answer-option__fill" style={fillStyle} aria-hidden="true" />
      <span className="ui-answer-option__label">{label}</span>
    </li>
  );
}
