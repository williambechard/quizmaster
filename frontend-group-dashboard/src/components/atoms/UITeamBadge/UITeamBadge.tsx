import type { CSSProperties } from "react";
import "./UITeamBadge.scss";

export interface UITeamBadgeProps {
  /** A colour token name, such as "team-1" (see ui/src/styles/tokens/_colors.scss). */
  colorToken: string;
}

/** Placeholder team badge: a square in the team colour. Real team graphics replace the square later. */
export function UITeamBadge({ colorToken }: UITeamBadgeProps) {
  return (
    <svg
      className="ui-team-badge"
      viewBox="0 0 10 10"
      role="img"
      aria-hidden="true"
      style={{ "--team-color": `var(--color-${colorToken})` } as CSSProperties}
    >
      <rect width="10" height="10" rx="1.5" />
    </svg>
  );
}
