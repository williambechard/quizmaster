import { UITeamEmblem } from "@quiz/ui";

export interface UITeamBadgeProps {
  /** The emblem key from data/teams.config.json. */
  emblem: string;
  /** The team colour (a hex value). */
  color: string;
  size?: string;
}

/** A team's emblem, shown next to its name. */
export function UITeamBadge({ emblem, color, size = "5rem" }: UITeamBadgeProps) {
  return <UITeamEmblem emblem={emblem} color={color} size={size} />;
}
