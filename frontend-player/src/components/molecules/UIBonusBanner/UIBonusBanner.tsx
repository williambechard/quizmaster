import type { BonusAnnouncement } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { useEffect, useRef } from "react";
import "./UIBonusBanner.scss";

/** How long the banner stays up before it closes on its own. */
const BONUS_BANNER_MS = 5000;

export interface UIBonusBannerProps {
  bonus: BonusAnnouncement;
  /** The viewing player's team. The banner is shown only when that team won the bonus. */
  teamId: number;
  onDismiss: () => void;
}

export function UIBonusBanner({ bonus, teamId, onDismiss }: UIBonusBannerProps) {
  // The latest onDismiss, so the timer below does not restart on every render of the parent.
  const dismissRef = useRef(onDismiss);
  useEffect(() => {
    dismissRef.current = onDismiss;
  }, [onDismiss]);
  useEffect(() => {
    const timer = setTimeout(() => dismissRef.current(), BONUS_BANNER_MS);
    return () => clearTimeout(timer);
  }, [bonus]);

  if (bonus.teamId !== teamId) {
    return null;
  }
  return (
    <div className="ui-bonus-banner" role="status">
      <p className="ui-bonus-banner__title">{bonus.title}</p>
      <p className="ui-bonus-banner__detail">
        {copy.game.bonusWon}: +<span>{bonus.points}</span> {copy.game.points}
      </p>
      <button className="ui-bonus-banner__close" type="button" onClick={onDismiss}>
        OK
      </button>
    </div>
  );
}
