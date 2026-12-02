import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rateLimiter";

describe("createRateLimiter", () => {
  it("limits after the allowance is used and frees up as the window passes", () => {
    let now = 0;
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000, now: () => now });

    limiter.record("ip");
    limiter.record("ip");
    expect(limiter.isLimited("ip")).toBe(true);

    now = 1001;
    expect(limiter.isLimited("ip")).toBe(false);
  });

  it("keeps keys separate", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000, now: () => 0 });
    limiter.record("a");
    expect(limiter.isLimited("a")).toBe(true);
    expect(limiter.isLimited("b")).toBe(false);
  });
});
