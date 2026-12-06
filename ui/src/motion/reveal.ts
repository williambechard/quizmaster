import revealJson from "@quiz/data/reveal.config.json";
import { entranceConfig, pickEntranceEffect } from "./entrance";

const landingPauseMs = (revealJson as { landingPauseMs: number }).landingPauseMs;

/**
 * When the projector's green lands on the correct answer, measured from the reveal. The team bars
 * come in first (one entrance, then a stagger for each team after the first), then the landing
 * pause. This mirrors landingAtMs in frontend-group-dashboard/src/lib/revealSequence.ts, so the
 * phones can hold their result until the same moment. `seed` is the round's deadline, as on the
 * projector.
 */
export function revealLandingMs(teamCount: number, seed: number): number {
  const effect = pickEntranceEffect(seed);
  const stagger = effect.staggerMs ?? entranceConfig.staggerMs;
  return entranceConfig.durationMs + Math.max(0, teamCount - 1) * stagger + landingPauseMs;
}
