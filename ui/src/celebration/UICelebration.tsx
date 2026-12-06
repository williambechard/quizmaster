import { useMemo } from "react";
import type { CSSProperties } from "react";
import "./UICelebration.scss";

/** Bright colours that read well on the dark projector backdrop. */
const COLORS = ["#ffd43b", "#ffffff", "#51cf66", "#74c0fc", "#ff922b"];

/** How many pieces burst out. */
const PIECE_COUNT = 90;

/** How long each piece lives, in ms. */
const LIFE_MS = 1400;

/** A value from 0 to 1 for a seed. The same seed always gives the same value, so the burst is pure. */
function scatter(seed: number): number {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

export interface UICelebrationProps {
  /** Where the burst starts, as a percentage of the screen width and height. */
  x: number;
  y: number;
}

/**
 * A one-time burst of confetti from a point on the screen, played when the correct answer lands.
 * Each piece flies out in its own direction, then falls and fades. It is drawn over the projector
 * and ignores the pointer, so it never blocks the content.
 */
export function UICelebration({ x, y }: UICelebrationProps) {
  const pieces = useMemo(() => {
    const seed = Math.round(x * 100) * 7 + Math.round(y * 100) * 13;
    return Array.from({ length: PIECE_COUNT }, (_, index) => {
      const at = (k: number) => scatter(seed + index * 11 + k);
      const angle = at(1) * Math.PI * 2;
      const distance = 180 + at(2) * 320;
      const style = {
        left: `${x}%`,
        top: `${y}%`,
        "--dx": `${Math.cos(angle) * distance}px`,
        "--dy": `${Math.sin(angle) * distance}px`,
        "--spin": `${(at(3) < 0.5 ? -1 : 1) * (360 + at(4) * 720)}deg`,
        "--size": `${6 + at(5) * 6}px`,
        "--color": COLORS[index % COLORS.length],
        "--delay": `${Math.round(at(6) * 120)}ms`,
        "--life": `${LIFE_MS}ms`,
      } as CSSProperties;
      return { key: index, style };
    });
  }, [x, y]);

  return (
    <div className="ui-celebration" aria-hidden="true">
      {pieces.map((piece) => (
        <span key={piece.key} className="ui-celebration__piece" style={piece.style} />
      ))}
    </div>
  );
}
