import { useMemo } from "react";
import type { CSSProperties } from "react";
import "./UICelebration.scss";

/** Bright colours that read well on the dark projector backdrop. */
const COLORS = ["#ffd43b", "#ffffff", "#51cf66", "#74c0fc", "#ff922b"];

/** How many pieces burst out. */
const PIECE_COUNT = 90;

/** How long each piece lives, in ms. */
const LIFE_MS = 1400;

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
  const pieces = useMemo(
    () =>
      Array.from({ length: PIECE_COUNT }, (_, index) => {
        const angle = Math.random() * Math.PI * 2;
        const distance = 180 + Math.random() * 320;
        const style = {
          left: `${x}%`,
          top: `${y}%`,
          "--dx": `${Math.cos(angle) * distance}px`,
          "--dy": `${Math.sin(angle) * distance}px`,
          "--spin": `${(Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 720)}deg`,
          "--size": `${6 + Math.random() * 6}px`,
          "--color": COLORS[index % COLORS.length],
          "--delay": `${Math.round(Math.random() * 120)}ms`,
          "--life": `${LIFE_MS}ms`,
        } as CSSProperties;
        return { key: index, style };
      }),
    [x, y],
  );

  return (
    <div className="ui-celebration" aria-hidden="true">
      {pieces.map((piece) => (
        <span key={piece.key} className="ui-celebration__piece" style={piece.style} />
      ))}
    </div>
  );
}
