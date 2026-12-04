import type { CSSProperties } from "react";
import { UICountUp } from "../../atoms/UICountUp/UICountUp";
import { UITeamBadge } from "../../atoms/UITeamBadge/UITeamBadge";
import "./UITeamBar.scss";

/** Matches $motion-tally in ui/src/styles/tokens/_motion.scss, so the bar, the count, and the label finish together. */
const TALLY_MS = 1000;

export interface UITeamBarProps {
  name: string;
  colorToken: string;
  /** The team's score after this round. */
  total: number;
  /** The team's score before this round. The bar starts here and the score counts up from here. */
  previousTotal: number;
  /** The highest score after this round, so the tallest bar fills the track. */
  maxTotal: number;
}

function percentOf(value: number, max: number): number {
  return max > 0 ? Math.round((value / max) * 100) : 0;
}

/**
 * One team: its score above a vertical bar, and its name and badge below. On reveal the bar rises
 * from the previous score to the new one, and the points float up from the top of the previous fill.
 */
export function UITeamBar({ name, colorToken, total, previousTotal, maxTotal }: UITeamBarProps) {
  const gained = total - previousTotal;
  // On the track, so the fill and the +points label both read the same values.
  const trackStyle = {
    "--bar-from": `${percentOf(previousTotal, maxTotal)}%`,
    "--bar-height": `${percentOf(total, maxTotal)}%`,
    "--team-color": `var(--color-${colorToken})`,
  } as CSSProperties;
  return (
    <div className="ui-team-bar">
      <p className="ui-team-bar__score">
        <UICountUp value={total} from={previousTotal} durationMs={TALLY_MS} />
      </p>
      <div className="ui-team-bar__track" style={trackStyle}>
        <div className="ui-team-bar__fill" />
        {gained > 0 ? (
          <span className="ui-team-bar__gain" aria-hidden="true">
            +{gained}
          </span>
        ) : null}
      </div>
      <p className="ui-team-bar__name">
        <UITeamBadge colorToken={colorToken} /> {name}
      </p>
    </div>
  );
}
