import type { BonusAnnouncement } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import "./UIBonusBanner.scss";

export interface UIBonusBannerProps {
  bonus: BonusAnnouncement;
  /** The viewing player's team. The banner is shown only when that team won the bonus. */
  teamId: number;
  onDismiss: () => void;
}

export function UIBonusBanner({ bonus, teamId, onDismiss }: UIBonusBannerProps) {
  if (bonus.teamId !== teamId) {
    return null;
  }
  return (
    <div className="ui-bonus-banner" role="status">
      <p className="ui-bonus-banner__title">{bonus.title}</p>
      <p className="ui-bonus-banner__detail">
        {copy.game.bonusWon}: +{bonus.points} {copy.game.points}
      </p>
      <button className="ui-bonus-banner__close" type="button" onClick={onDismiss}>
        OK
      </button>
    </div>
  );
}
