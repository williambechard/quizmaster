import { useEffect, useState } from "react";
import "./UICountUp.scss";

const COUNT_MS = 1000;

export interface UICountUpProps {
  value: number;
}

/** Counts from zero up to `value`. With reduced motion on, it shows the final number at once. */
export function UICountUp({ value }: UICountUpProps) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [counted, setCounted] = useState(0);
  const shown = reduceMotion ? value : counted;

  useEffect(() => {
    if (reduceMotion) {
      return undefined;
    }
    let frame = 0;
    const started = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / COUNT_MS);
      setCounted(Math.round(value * progress));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduceMotion]);

  return <span className="ui-count-up">{shown}</span>;
}
