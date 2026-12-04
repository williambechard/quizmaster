import type { TeamRoundScore } from "@quiz/shared";
import { UITeamBar } from "../../molecules/UITeamBar/UITeamBar";
import "./UITeamBars.scss";

export interface UITeamBarsProps {
  teams: TeamRoundScore[];
}

/** The teams after a round: one bar each, tallest first. */
export function UITeamBars({ teams }: UITeamBarsProps) {
  const ranked = [...teams].sort((a, b) => b.total - a.total);
  const maxTotal = Math.max(0, ...ranked.map((team) => team.total));
  return (
    <section className="ui-team-bars">
      {ranked.map((team) => (
        <UITeamBar
          key={team.teamId}
          name={team.name}
          colorToken={team.colorToken}
          total={team.total}
          previousTotal={team.total - team.roundPoints}
          maxTotal={maxTotal}
        />
      ))}
    </section>
  );
}
