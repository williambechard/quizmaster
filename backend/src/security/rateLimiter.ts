// Sliding-window rate limiter kept in memory. Used for room creation, wrong codes,
// and socket event spam (design/17_security.md, "Availability and denial of service").
export interface RateLimiterOptions {
  limit: number;
  windowMs: number;
  now: () => number;
}

export interface RateLimiter {
  /** True when the key has used up its allowance in the current window. */
  isLimited(key: string): boolean;
  /** Counts one event against the key. */
  record(key: string): void;
}

export function createRateLimiter(options: RateLimiterOptions): RateLimiter {
  const events = new Map<string, number[]>();

  function recentEvents(key: string): number[] {
    const cutoff = options.now() - options.windowMs;
    const recent = (events.get(key) ?? []).filter((timestamp) => timestamp > cutoff);
    if (recent.length === 0) {
      events.delete(key);
    } else {
      events.set(key, recent);
    }
    return recent;
  }

  return {
    isLimited(key) {
      return recentEvents(key).length >= options.limit;
    },
    record(key) {
      const recent = recentEvents(key);
      recent.push(options.now());
      events.set(key, recent);
    },
  };
}
