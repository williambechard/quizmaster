import { useEffect, useState } from "react";
import "./UICountUp.scss";

const COUNT_MS = 1000;

export interface UICountUpProps {
  value: number;
  /** The number to count from. Defaults to zero. */
  from?: number;
  /** How long the count takes, in ms. */
  durationMs?: number;
  /** Wait this long before counting, in ms. The number shows the from value until then. */
  delayMs?: number;
}

/** Counts from `from` (zero by default) up to `value`. With reduced motion on, it shows the final number at once. */
export function UICountUp({ value, from = 0, durationMs = COUNT_MS, delayMs = 0 }: UICountUpProps) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [counted, setCounted] = useState(from);
  const shown = reduceMotion ? value : counted;

  useEffect(() => {
    if (reduceMotion) {
      return undefined;
    }
    let frame = 0;
    const started = performance.now() + delayMs;
    const tick = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - started) / durationMs));
      setCounted(Math.round(from + (value - from) * progress));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, from, durationMs, delayMs, reduceMotion]);

  return <span className="ui-count-up">{shown}</span>;
}
