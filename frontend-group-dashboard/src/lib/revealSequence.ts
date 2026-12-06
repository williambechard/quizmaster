import { useEffect, useMemo, useState } from "react";
import type { RevealView } from "@quiz/shared";
import revealJson from "@quiz/data/reveal.config.json";
import { entranceConfig, pickEntranceEffect } from "@quiz/ui";

export interface RevealTimingConfig {
  flashStartMs: number;
  flashDecay: number;
  flashMinMs: number;
  landingPauseMs: number;
}

export const revealConfig = revealJson as RevealTimingConfig;

/** One moment of the reveal: which option is lit, or the landing on the correct answer. */
export interface RevealStep {
  atMs: number;
  /** The option lit at this step (-1 for numeric questions, which have no options). */
  index: number;
  /** True for the final step, when the correct answer lands and the reveal completes. */
  landed: boolean;
}

/**
 * When the team bars are fully in place, measured from the reveal. Each team enters with the
 * answers' entrance effect, one after another, so the last team settles after the first team's
 * entrance plus the stagger for each team after it, then the landing pause.
 */
export function landingAtMs(teamCount: number, seed: number, config = revealConfig): number {
  const effect = pickEntranceEffect(seed);
  const stagger = effect.staggerMs ?? entranceConfig.staggerMs;
  return entranceConfig.durationMs + Math.max(0, teamCount - 1) * stagger + config.landingPauseMs;
}

/**
 * The flash sequence: each option lights in turn, the gap between lights shrinks by flashDecay
 * (down to flashMinMs), until the landing at `landAtMs` on the correct option.
 */
export function buildRevealTimeline(
  optionCount: number,
  correctIndex: number,
  landAtMs: number,
  config: RevealTimingConfig = revealConfig,
): RevealStep[] {
  if (optionCount === 0) {
    return [{ atMs: landAtMs, index: -1, landed: true }];
  }
  const steps: RevealStep[] = [];
  let atMs = 0;
  let gap = config.flashStartMs;
  let flash = 0;
  while (atMs < landAtMs) {
    steps.push({ atMs, index: flash % optionCount, landed: false });
    atMs += gap;
    flash += 1;
    gap = Math.max(config.flashMinMs, gap * config.flashDecay);
  }
  steps.push({ atMs: landAtMs, index: correctIndex, landed: true });
  return steps;
}

export interface RevealSequence {
  /** The correct answer has landed: fills, grey wrong answers, and the points flight can show. */
  landed: boolean;
  /** The option lit right now, while the answers flash. Null once landed. */
  flashIndex: number | null;
  /** When the landing happens, measured from the reveal. Team bars and their counts start here. */
  landAtMs: number;
}

/**
 * Runs the reveal for a round: flashes the options on a timer, then lands. The state is tied to
 * the reveal object, so one round's progress never shows on the next.
 */
export function useRevealSequence(
  reveal: RevealView | null,
  options: string[] | null,
  seed: number,
): RevealSequence {
  const teamCount = reveal?.teams.length ?? 0;
  const correctIndex = reveal && options ? options.indexOf(String(reveal.correctAnswer)) : -1;
  const landAtMs = useMemo(() => landingAtMs(teamCount, seed), [teamCount, seed]);
  const timeline = useMemo(
    () => buildRevealTimeline(options?.length ?? 0, correctIndex, landAtMs),
    [options, correctIndex, landAtMs],
  );
  const [progress, setProgress] = useState<{ reveal: RevealView; step: number } | null>(null);

  useEffect(() => {
    if (!reveal) {
      return undefined;
    }
    const timers = timeline.map((step, index) =>
      setTimeout(() => setProgress({ reveal, step: index }), step.atMs),
    );
    return () => timers.forEach(clearTimeout);
  }, [reveal, timeline]);

  const current = progress?.reveal === reveal && progress ? progress.step : -1;
  const step = current >= 0 ? timeline[current] : undefined;
  return {
    landed: step?.landed ?? false,
    flashIndex: step && !step.landed && step.index >= 0 ? step.index : null,
    landAtMs,
  };
}
