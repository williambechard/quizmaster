import type { CSSProperties } from "react";
import { UICountUp } from "../../atoms/UICountUp/UICountUp";
import { UITeamBadge } from "../../atoms/UITeamBadge/UITeamBadge";
import "./UITeamBar.scss";

/** Matches $motion-tally in ui/src/styles/tokens/_motion.scss, so the bar and the count finish together. */
const TALLY_MS = 1000;

export interface UITeamBarProps {
  teamId: number;
  name: string;
  color: string;
  emblem: string;
  /** The team's score after this round. */
  total: number;
  /** The team's score before this round. The bar starts here and the score counts up from here. */
  previousTotal: number;
  /** The highest score after this round, so the tallest bar fills the track. */
  maxTotal: number;
  /** Wait this long before the bar and the score move (the landing on the correct answer). */
  tallyDelayMs?: number;
  /** This team won the bonus: its bar glows while the banner is up. */
  bonus?: boolean;
}

function percentOf(value: number, max: number): number {
  return max > 0 ? Math.round((value / max) * 100) : 0;
}

/**
 * One team: its score above a vertical bar, and its name and badge below. The bar holds at the
 * previous score until the tally starts, then rises to the new one. The points arrive from the
 * correct answer (the track is the flight target).
 */
export function UITeamBar({
  teamId,
  name,
  color,
  emblem,
  total,
  previousTotal,
  maxTotal,
  tallyDelayMs = 0,
  bonus = false,
}: UITeamBarProps) {
  // On the track, so the fill reads the same values.
  const trackStyle = {
    "--bar-from": `${percentOf(previousTotal, maxTotal)}%`,
    "--bar-height": `${percentOf(total, maxTotal)}%`,
    "--team-color": `${color}`,
    "--tally-delay": `${tallyDelayMs}ms`,
  } as CSSProperties;
  return (
    <div className="ui-team-bar">
      <p className="ui-team-bar__score">
        <UICountUp
          value={total}
          from={previousTotal}
          durationMs={TALLY_MS}
          delayMs={tallyDelayMs}
        />
      </p>
      <div
        className={`ui-team-bar__track${bonus ? " ui-team-bar__track--bonus" : ""}`}
        style={trackStyle}
        data-flight-target={teamId}
      >
        <div className="ui-team-bar__fill" />
      </div>
      <p className="ui-team-bar__name">
        <UITeamBadge emblem={emblem} color={color} /> {name}
      </p>
    </div>
  );
}
