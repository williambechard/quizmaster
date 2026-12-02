import type { GameEnded } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import "./EndScreen.scss";

export interface EndScreenProps {
  ended: GameEnded;
  teamId: number;
  playerTotal: number;
}

export function EndScreen({ ended, teamId, playerTotal }: EndScreenProps) {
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
          <li key={standing.teamId}>
            #{standing.rank} {standing.name}: {standing.total}
          </li>
        ))}
      </ol>
    </main>
  );
}
