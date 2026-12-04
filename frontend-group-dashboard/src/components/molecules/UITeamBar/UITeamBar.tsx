import type { CSSProperties } from "react";
import { UICountUp } from "../../atoms/UICountUp/UICountUp";
import { UITeamBadge } from "../../atoms/UITeamBadge/UITeamBadge";
import "./UITeamBar.scss";

export interface UITeamBarProps {
  name: string;
  colorToken: string;
  /** The team's score after this round. */
  total: number;
  /** The team's score before this round. The score counts up from here. */
  previousTotal: number;
  /** The highest score among the teams, so the tallest bar fills the track. */
  maxTotal: number;
}

/** One team: its score above a vertical bar, and its name and badge below. */
export function UITeamBar({ name, colorToken, total, previousTotal, maxTotal }: UITeamBarProps) {
  const share = maxTotal > 0 ? Math.round((total / maxTotal) * 100) : 0;
  return (
    <div className="ui-team-bar">
      <p className="ui-team-bar__score">
        <UICountUp value={total} from={previousTotal} />
      </p>
      <div className="ui-team-bar__track">
        <div
          className="ui-team-bar__fill"
          style={
            {
              "--bar-height": `${share}%`,
              "--team-color": `var(--color-${colorToken})`,
            } as CSSProperties
          }
        />
      </div>
      <p className="ui-team-bar__name">
        <UITeamBadge colorToken={colorToken} /> {name}
      </p>
    </div>
  );
}
