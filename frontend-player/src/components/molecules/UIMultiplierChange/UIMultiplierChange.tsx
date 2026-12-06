import { useEffect, useState } from "react";
import copy from "@quiz/data/copy.config.json";
import "./UIMultiplierChange.scss";

/** How long the old multiplier shows before the change animates in, in ms. */
const CHANGE_DELAY_MS = 800;

export interface UIMultiplierChangeProps {
  /** The multiplier before this answer. */
  previous: number;
  /** The multiplier after this answer. */
  current: number;
}

/**
 * The streak multiplier. It first shows the previous value, then after a short pause it punches to
 * the new value and a +1 or -1 chip floats up beside it (green for up, red for down).
 */
export function UIMultiplierChange({ previous, current }: UIMultiplierChangeProps) {
  const [shown, setShown] = useState(previous);
  const [settled, setSettled] = useState(previous === current);

  useEffect(() => {
    if (previous === current) {
      return undefined;
    }
    const timer = setTimeout(() => {
      setShown(current);
      setSettled(true);
    }, CHANGE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [previous, current]);

  const delta = current - previous;
  const direction = delta > 0 ? "up" : delta < 0 ? "down" : "same";
  const animating = settled && direction !== "same";

  return (
    <span className={`ui-multiplier-change ui-multiplier-change--${direction}`}>
      <span
        key={shown}
        className={`ui-multiplier-change__value${animating ? " ui-multiplier-change__value--punch" : ""}`}
      >
        {shown}x
      </span>
      {animating ? (
        <span className="ui-multiplier-change__delta" aria-hidden="true">
          {delta > 0 ? `+${delta}` : copy.game.multiplierReset}
        </span>
      ) : null}
    </span>
  );
}
