import { useMemo } from "react";
import type { CSSProperties } from "react";
import { entranceStyle, pickEntranceEffect, type EntranceEffect } from "./entrance";

export interface EntranceProps {
  className: string;
  style: CSSProperties;
}

export interface EntranceApi {
  effect: EntranceEffect;
  /** Class and style for the item at `index` in the group. Spread them onto the element. */
  forItem: (index: number) => EntranceProps;
}

/**
 * One random effect for a question. Pass a value that changes once per question (the round's
 * server deadline works, since both screens see the same one). Every item in the group uses
 * the returned effect.
 */
export function useEntrance(seed: number): EntranceApi {
  return useMemo(() => {
    const effect = pickEntranceEffect(seed);
    console.info("[entrance] effect", effect.id, "seed", seed);
    return {
      effect,
      forItem: (index: number) => ({
        className: "ui-entrance",
        style: entranceStyle(effect, index),
      }),
    };
  }, [seed]);
}
