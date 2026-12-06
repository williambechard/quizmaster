import { useState } from "react";
import backgroundJson from "@quiz/data/background.config.json";

export interface BackgroundPreset {
  id: string;
  label: string;
  options: Record<string, unknown>;
}

/** A colour scheme: a dark base, the glow behind the gradient, and the particle colours. */
export interface BackgroundPalette {
  id: string;
  background: string;
  glow: string;
  particles: string[];
}

export interface BackgroundConfig {
  breatheSeconds: number;
  /** "random" (default) shuffles the backgrounds. "sequential" steps through them in file order. */
  order?: "random" | "sequential";
  backgrounds: BackgroundPreset[];
  palettes: BackgroundPalette[];
}

export const backgroundConfig = backgroundJson as BackgroundConfig;

/**
 * A random order of all the items. The first one is never `avoid` (the last one shown before this
 * order), so the same item does not appear twice in a row across a reshuffle.
 */
export function shuffledOrder(count: number, avoid: number, random: () => number): number[] {
  const order = Array.from({ length: count }, (_, index) => index);
  for (let index = order.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [order[index], order[swap]] = [order[swap] as number, order[index] as number];
  }
  if (count > 1 && order[0] === avoid) {
    [order[0], order[1]] = [order[1] as number, order[0] as number];
  }
  return order;
}

interface Deck {
  order: number[];
  position: number;
}

/** The deck one step on: the next item in the order, or a fresh order once all have shown. */
function nextDeck(deck: Deck, count: number, random: () => number, sequential: boolean): Deck {
  if (deck.position + 1 < deck.order.length) {
    return { order: deck.order, position: deck.position + 1 };
  }
  if (sequential) {
    return { order: deck.order, position: 0 };
  }
  const last = deck.order[deck.order.length - 1] ?? -1;
  return { order: shuffledOrder(count, last, random), position: 0 };
}

/**
 * The index of the item to show for the current step (for example, the current question). Each new
 * step moves to the next item. By default every item shows once, in random order, before any
 * repeats. With `sequential`, the items show in list order and then start again from the first.
 */
export function useStepIndex(
  count: number,
  step: number,
  random = Math.random,
  sequential = false,
): number {
  const [deck, setDeck] = useState<Deck>(() => ({
    order: sequential
      ? Array.from({ length: count }, (_, index) => index)
      : shuffledOrder(count, -1, random),
    position: 0,
  }));
  const [seenStep, setSeenStep] = useState(step);
  // Advancing while rendering (not in an effect) keeps the background in step with the question
  // on the same render, so the screen never shows one question with the last question's background.
  if (step !== seenStep) {
    setSeenStep(step);
    setDeck(nextDeck(deck, count, random, sequential));
  }
  return deck.order[deck.position] ?? 0;
}

/**
 * The preset's options with the palette applied: the base colour as the background, and the
 * palette's colours for the particles (and for the links between them, if the preset draws links).
 */
export function themedOptions(
  preset: BackgroundPreset,
  palette: BackgroundPalette,
): Record<string, unknown> {
  const options = preset.options;
  const particles = (options.particles ?? {}) as Record<string, unknown>;
  const links = particles.links as Record<string, unknown> | undefined;
  return {
    ...options,
    background: { color: { value: palette.background } },
    particles: {
      ...particles,
      color: { value: palette.particles },
      ...(links ? { links: { ...links, color: palette.particles[0] } } : {}),
    },
  };
}
