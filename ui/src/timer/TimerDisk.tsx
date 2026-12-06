import type { CSSProperties } from "react";
import "./TimerDisk.scss";

export interface TimerDiskProps {
  secondsLeft: number;
  /** The share of the time left, from 0 to 1. The filled part of the disk shows this share. */
  fraction: number;
  paused?: boolean;
  /** md for the phones, lg for the projector. */
  size?: "md" | "lg";
}

/**
 * A filled disk that empties clockwise as the time runs out, with the seconds in the middle. It
 * turns amber, then red, as the time gets short. Shared by the projector and the phones.
 */
export function TimerDisk({ secondsLeft, fraction, paused = false, size = "md" }: TimerDiskProps) {
  const level = fraction > 0.5 ? "high" : fraction > 0.25 ? "mid" : "low";
  const style = { "--progress": `${fraction * 100}%` } as CSSProperties;
  return (
    <span className={`ui-timer-disk ui-timer-disk--${size} ui-timer-disk--${level}`} style={style}>
      <span className="ui-timer-disk__number">{paused ? "||" : secondsLeft}</span>
    </span>
  );
}
