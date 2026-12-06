import type { GameEnded, TeamRoundScore } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { UIPlayerLeaderboard } from "../UIPlayerLeaderboard/UIPlayerLeaderboard";
import { UITeamBars } from "../UITeamBars/UITeamBars";
import "./UIFinalBoard.scss";

export interface UIFinalBoardProps {
  ended: GameEnded;
}

/**
 * The final screen on the projector: the team bars, with the individual standings beside them, in
 * the same space. Each bar shows the team's final total.
 */
export function UIFinalBoard({ ended }: UIFinalBoardProps) {
  const teams: TeamRoundScore[] = ended.standings.map((row) => ({
    teamId: row.teamId,
    name: row.name,
    color: row.color,
    emblem: row.emblem,
    roundPoints: 0,
    answerPoints: 0,
    bonusPoints: 0,
    total: row.total,
  }));
  return (
    <section className="ui-final-board">
      <h2 className="ui-final-board__title">{copy.host.endTitle}</h2>
      <div className="ui-final-board__body">
        <UITeamBars teams={teams} seed={0} />
        <UIPlayerLeaderboard players={ended.players} teams={ended.standings} />
      </div>
    </section>
  );
}
