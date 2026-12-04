// Answer entrance effects. The tunable values live in data/entrance.config.json; this module
// reads them and turns one effect into CSS custom properties for the .ui-entrance class
// (ui/src/styles/motion/_entrance.scss).
import entranceJson from "@quiz/data/entrance.config.json";
import type { CSSProperties } from "react";

export interface EntranceEffect {
  id: string;
  label: string;
  fromX: string;
  fromY: string;
  rotateDeg: number;
  rotateXDeg: number;
  scale: number;
  easing: string;
  /** Audio file for this effect, or null. Playback is added with the sound work. */
  sound: string | null;
  staggerMs?: number;
}

export interface EntranceConfig {
  durationMs: number;
  staggerMs: number;
  effects: EntranceEffect[];
}

export const entranceConfig = entranceJson as EntranceConfig;

/**
 * Picks an effect from a seed with an integer hash. The same seed always gives the same effect,
 * so the projector and the player show the same one for the same question, and different
 * questions (with different seeds) get varied effects.
 */
export function pickEntranceEffect(
  seed: number,
  effects: readonly EntranceEffect[] = entranceConfig.effects,
): EntranceEffect {
  let hash = Math.trunc(seed) | 0;
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  hash ^= hash >>> 16;
  const index = (hash >>> 0) % effects.length;
  return effects[index] as EntranceEffect;
}

/**
 * The CSS custom properties for one item. `index` is the item's place in the group, so items
 * animate one after another, each `staggerMs` after the one before.
 */
export function entranceStyle(
  effect: EntranceEffect,
  index: number,
  config: EntranceConfig = entranceConfig,
): CSSProperties {
  const stagger = effect.staggerMs ?? config.staggerMs;
  return {
    "--entrance-duration": `${config.durationMs}ms`,
    "--entrance-delay": `${index * stagger}ms`,
    "--entrance-easing": effect.easing,
    "--entrance-from-x": effect.fromX,
    "--entrance-from-y": effect.fromY,
    "--entrance-rotate": `${effect.rotateDeg}deg`,
    "--entrance-rotate-x": `${effect.rotateXDeg}deg`,
    "--entrance-scale": String(effect.scale),
  } as CSSProperties;
}
