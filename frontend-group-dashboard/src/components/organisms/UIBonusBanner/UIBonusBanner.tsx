import { useEffect, type CSSProperties } from "react";
import type { BonusAnnouncement } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import "./UIBonusBanner.scss";

/** How long the banner stays up, in ms. */
const SHOW_MS = 4000;

export interface UIBonusBannerProps {
  bonus: BonusAnnouncement;
  /** Wait this long before the banner shows, so it can follow the points landing. */
  delayMs?: number;
  onDone: () => void;
}

/**
 * A slim banner across the top of the projector that names a bonus and the team that won it. It
 * does not capture the screen (no pointer events), so the reveal stays visible underneath.
 */
export function UIBonusBanner({ bonus, delayMs = 0, onDone }: UIBonusBannerProps) {
  useEffect(() => {
    const timer = setTimeout(onDone, delayMs + SHOW_MS);
    return () => clearTimeout(timer);
  }, [bonus, delayMs, onDone]);

  return (
    <div
      className="ui-bonus-banner"
      role="status"
      style={
        {
          "--banner-delay": `${delayMs}ms`,
          "--banner-show": `${SHOW_MS}ms`,
        } as CSSProperties
      }
    >
      <p className="ui-bonus-banner__label">{copy.host.bonusLabel}</p>
      <h2 className="ui-bonus-banner__title">{bonus.title}</h2>
      <p className="ui-bonus-banner__team">
        {bonus.teamName} +{bonus.points}
      </p>
    </div>
  );
}
