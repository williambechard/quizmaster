import type { PlayerResult, RevealView } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import "./RevealScreen.scss";

export interface RevealScreenProps {
  reveal: RevealView;
  result: PlayerResult | null;
  teamId: number;
}

export function RevealScreen({ reveal, result, teamId }: RevealScreenProps) {
  const teamRow = reveal.teams.find((team) => team.teamId === teamId);
  const verdict = !result?.answered
    ? copy.game.noAnswer
    : result.correct
      ? copy.game.correct
      : copy.game.incorrect;

  return (
    <main className="reveal-screen">
      <p className="reveal-screen__progress">
        {reveal.roundNumber} / {reveal.totalRounds}
      </p>
      <h1 className="reveal-screen__verdict" data-correct={result?.correct ? "yes" : "no"}>
        {verdict}
      </h1>
      <p className="reveal-screen__answer">{String(reveal.correctAnswer)}</p>

      {result ? (
        <dl className="reveal-screen__stats">
          <div>
            <dt>{copy.game.points}</dt>
            <dd>{result.points}</dd>
          </div>
          <div>
            <dt>{copy.game.streak}</dt>
            <dd>{result.streak}</dd>
          </div>
          <div>
            <dt>{copy.game.multiplier}</dt>
            <dd>{result.multiplier}x</dd>
          </div>
          <div>
            <dt>{copy.game.yourTotal}</dt>
            <dd>{result.playerTotal}</dd>
          </div>
        </dl>
      ) : null}

      {teamRow ? (
        <p className="reveal-screen__team">
          {teamRow.name}: +{teamRow.roundPoints} ({copy.game.teamTotal} {teamRow.total})
        </p>
      ) : null}
      <p className="reveal-screen__next">{copy.game.nextRound}</p>
    </main>
  );
}
