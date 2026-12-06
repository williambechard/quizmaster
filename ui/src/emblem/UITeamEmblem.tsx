import type { CSSProperties } from "react";
import { emblemUrl } from "./emblemUrl";
import "./UITeamEmblem.scss";

export interface UITeamEmblemProps {
  /** The emblem key from data/teams.config.json (the PNG file name without .png). */
  emblem: string;
  /** The team colour. Shown as a dot if the emblem file is missing. */
  color: string;
  /** Height of the emblem, as any CSS length. */
  size?: string;
}

/** A team's emblem picture. Decorative: the team name next to it is what is read out. */
export function UITeamEmblem({ emblem, color, size = "2rem" }: UITeamEmblemProps) {
  const url = emblemUrl(emblem);
  const style = { "--emblem-size": size, "--team-color": color } as CSSProperties;
  if (!url) {
    return (
      <span className="ui-team-emblem ui-team-emblem--fallback" style={style} aria-hidden="true" />
    );
  }
  return <img className="ui-team-emblem" src={url} alt="" style={style} />;
}
