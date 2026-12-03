import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CAROUSEL_STEP_RATIO } from "./carouselMetrics";

describe("CAROUSEL_STEP_RATIO", () => {
  it("matches the carousel shift token", () => {
    const tokens = readFileSync(new URL("../styles/tokens/_size.scss", import.meta.url), "utf8");
    const match = /\$size-carousel-shift:\s*([\d.]+)%;/.exec(tokens);
    expect(match?.[1]).toBeDefined();
    expect(Number(match?.[1]) / 100).toBe(CAROUSEL_STEP_RATIO);
  });
});
