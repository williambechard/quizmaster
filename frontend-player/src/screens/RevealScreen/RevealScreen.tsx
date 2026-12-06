import type { PlayerResult, RevealView } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { UITeamEmblem } from "@quiz/ui";
import { UIMultiplierChange } from "../../components/molecules/UIMultiplierChange/UIMultiplierChange";
import { UICelebration } from "@quiz/ui";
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
      {result?.correct ? <UICelebration x={50} y={40} /> : null}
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
            <dd>
              <UIMultiplierChange
                previous={result.previousMultiplier}
                current={result.multiplier}
              />
            </dd>
          </div>
          <div>
            <dt>{copy.game.yourTotal}</dt>
            <dd>{result.playerTotal}</dd>
          </div>
        </dl>
      ) : null}

      {teamRow ? (
        <div className="reveal-screen__team">
          <UITeamEmblem emblem={teamRow.emblem} color={teamRow.color} size="4rem" />
          <p className="reveal-screen__team-text">
            {teamRow.name}: +{teamRow.roundPoints} ({copy.game.teamTotal} {teamRow.total})
            {teamRow.bonusPoints > 0 ? (
              <span className="reveal-screen__team-detail">
                {copy.game.teamAnswers} +{teamRow.answerPoints} · {copy.game.teamBonus} +
                {teamRow.bonusPoints}
              </span>
            ) : null}
          </p>
        </div>
      ) : null}
      <p className="reveal-screen__next">{copy.game.nextRound}</p>
    </main>
  );
}
