import { useEffect } from "react";
import type { BonusAnnouncement } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import "./UIBonusTakeover.scss";

const SHOW_MS = 5000;

export interface UIBonusTakeoverProps {
  bonus: BonusAnnouncement;
  onDone: () => void;
}

/** Full-screen announcement that names the winning team and the bonus (decision D5). */
export function UIBonusTakeover({ bonus, onDone }: UIBonusTakeoverProps) {
  useEffect(() => {
    const timer = setTimeout(onDone, SHOW_MS);
    return () => clearTimeout(timer);
  }, [bonus, onDone]);

  return (
    <div className="ui-bonus-takeover" role="status">
      <p className="ui-bonus-takeover__label">{copy.host.bonusLabel}</p>
      <h2 className="ui-bonus-takeover__title">{bonus.title}</h2>
      <p className="ui-bonus-takeover__team">
        {bonus.teamName} +{bonus.points}
      </p>
    </div>
  );
}
