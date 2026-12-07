import { useEffect, useState } from "react";
import type { GameEnded } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { UITeamEmblem } from "@quiz/ui";
import "./EndScreen.scss";

export interface EndScreenProps {
  ended: GameEnded;
  teamId: number;
  playerTotal: number;
  onLeave: () => void;
}

export function EndScreen({ ended, teamId, playerTotal, onLeave }: EndScreenProps) {
  const row = ended.standings.find((standing) => standing.teamId === teamId);
  const [confirming, setConfirming] = useState(false);

  // Escape closes the confirmation, the same as Cancel.
  useEffect(() => {
    if (!confirming) {
      return undefined;
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setConfirming(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirming]);

  return (
    <main className="end-screen">
      <h1 className="end-screen__title">{copy.game.endTitle}</h1>
      {row ? (
        <p className="end-screen__placing">
          {copy.game.placing} {row.name}: #{row.rank} ({row.total} {copy.game.points})
        </p>
      ) : null}
      <p className="end-screen__total">
        {copy.game.yourTotal}: {playerTotal}
      </p>
      <ol className="end-screen__list">
        {ended.standings.map((standing) => (
          <li key={standing.teamId} className="end-screen__row">
            <span className="end-screen__rank">#{standing.rank}</span>
            <UITeamEmblem emblem={standing.emblem} color={standing.color} size="4rem" />
            <span className="end-screen__team">
              {standing.name}
              <span className="end-screen__team-total">{standing.total}</span>
            </span>
          </li>
        ))}
      </ol>
      <button className="end-screen__back" type="button" onClick={() => setConfirming(true)}>
        {copy.game.backToJoin}
      </button>
      {confirming ? (
        <div className="end-screen__overlay">
          <div
            className="end-screen__dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="end-screen-leave-title"
            aria-describedby="end-screen-leave-body"
          >
            <h2 id="end-screen-leave-title" className="end-screen__dialog-title">
              {copy.game.leaveConfirmTitle}
            </h2>
            <p id="end-screen-leave-body" className="end-screen__dialog-body">
              {copy.game.leaveConfirmBody}
            </p>
            <div className="end-screen__dialog-actions">
              <button
                className="end-screen__dialog-cancel"
                type="button"
                autoFocus
                onClick={() => setConfirming(false)}
              >
                {copy.game.leaveCancel}
              </button>
              <button className="end-screen__dialog-confirm" type="button" onClick={onLeave}>
                {copy.game.leaveConfirm}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
