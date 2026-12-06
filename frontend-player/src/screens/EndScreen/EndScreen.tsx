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
            <UITeamEmblem emblem={standing.emblem} color={standing.color} size="8rem" />
            <span className="end-screen__team">
              {standing.name}
              <span className="end-screen__team-total">{standing.total}</span>
            </span>
          </li>
        ))}
      </ol>
      <button className="end-screen__back" type="button" onClick={onLeave}>
        {copy.game.backToJoin}
      </button>
    </main>
  );
}
