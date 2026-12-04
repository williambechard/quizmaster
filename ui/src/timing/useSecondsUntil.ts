import { useEffect, useState } from "react";

/**
 * Whole seconds from now until `targetMs`, using the server clock. `serverNowMs` is the server's
 * time when the round arrived, so the offset to this device's clock is taken once. Returns 0 once
 * the target has passed.
 */
export function useSecondsUntil(targetMs: number, serverNowMs: number): number {
  const [seconds, setSeconds] = useState(() =>
    Math.max(0, Math.ceil((targetMs - serverNowMs) / 1000)),
  );
  useEffect(() => {
    const offset = serverNowMs - Date.now();
    const tick = () => {
      setSeconds(Math.max(0, Math.ceil((targetMs - (Date.now() + offset)) / 1000)));
    };
    tick();
    const timer = setInterval(tick, 100);
    return () => clearInterval(timer);
  }, [targetMs, serverNowMs]);
  return seconds;
}
