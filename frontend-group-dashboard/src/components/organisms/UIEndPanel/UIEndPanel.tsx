import type { GameEnded } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import "./UIEndPanel.scss";

export interface UIEndPanelProps {
  ended: GameEnded;
}

/** Final team standings for the projector. */
export function UIEndPanel({ ended }: UIEndPanelProps) {
  return (
    <section className="ui-end-panel">
      <h2 className="ui-end-panel__title">{copy.host.endTitle}</h2>
      <ol className="ui-end-panel__list">
        {ended.standings.map((row) => (
          <li key={row.teamId} className="ui-end-panel__row">
            <span className="ui-end-panel__rank">#{row.rank}</span>
            <span>{row.name}</span>
            <span className="ui-end-panel__total">{row.total}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
