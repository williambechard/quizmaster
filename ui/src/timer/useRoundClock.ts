import { useEffect, useState } from "react";

/** The fields of a round that the clock needs. Works for the projector and the phones alike. */
export interface RoundClockInput {
  /** When the answer window closes (server ms). */
  deadlineMs: number;
  /** The server's clock at the moment the round was sent (ms since epoch). */
  serverNowMs: number;
  timeLimitSeconds: number;
  paused: boolean;
}

export interface RoundClock {
  /** Whole seconds left, rounded up. */
  secondsLeft: number;
  /** The share of the time limit still left, from 0 to 1. */
  fraction: number;
}

/**
 * The time left in a round, on the server clock. The offset is taken when the round arrives, so
 * a device with a wrong clock still counts down correctly. While the round is paused the clock
 * stands still; the next round carries a new deadline.
 */
export function useRoundClock(round: RoundClockInput): RoundClock {
  const [clock, setClock] = useState<RoundClock>({
    secondsLeft: round.timeLimitSeconds,
    fraction: 1,
  });
  useEffect(() => {
    if (round.paused) {
      return undefined;
    }
    const offset = round.serverNowMs - Date.now();
    const totalMs = round.timeLimitSeconds * 1000;
    const update = () => {
      const leftMs = Math.max(0, round.deadlineMs - (Date.now() + offset));
      setClock({
        secondsLeft: Math.ceil(leftMs / 1000),
        fraction: totalMs > 0 ? Math.min(1, leftMs / totalMs) : 0,
      });
    };
    update();
    const timer = setInterval(update, 100);
    return () => clearInterval(timer);
  }, [round.deadlineMs, round.serverNowMs, round.paused, round.timeLimitSeconds]);
  return clock;
}
