import type { TeamRoundScore } from "@quiz/shared";
import { useEntrance } from "@quiz/ui";
import { UITeamBar } from "../../molecules/UITeamBar/UITeamBar";
import "./UITeamBars.scss";

export interface UITeamBarsProps {
  teams: TeamRoundScore[];
  /** Same seed as the question's answers (the round's deadline), so the teams use that question's entrance. */
  seed: number;
  /** When the bars start to tally, measured from when this component mounted. */
  tallyDelayMs?: number;
  /** The team that won the bonus this round, if the banner is showing. */
  bonusTeamId?: number | null;
}

/** The teams after a round: one bar each, tallest first. Each team enters with the answers' entrance effect. */
export function UITeamBars({ teams, seed, tallyDelayMs = 0, bonusTeamId = null }: UITeamBarsProps) {
  const entrance = useEntrance(seed);
  const ranked = [...teams].sort((a, b) => b.total - a.total);
  const maxTotal = Math.max(0, ...ranked.map((team) => team.total));
  return (
    <section className="ui-team-bars">
      {ranked.map((team, index) => (
        <div
          key={team.teamId}
          className={`ui-team-bars__item ${entrance.forItem(index).className}`}
          style={entrance.forItem(index).style}
        >
          <UITeamBar
            teamId={team.teamId}
            name={team.name}
            color={team.color}
            emblem={team.emblem}
            total={team.total}
            previousTotal={team.total - team.roundPoints}
            maxTotal={maxTotal}
            tallyDelayMs={tallyDelayMs}
            bonus={team.teamId === bonusTeamId}
          />
        </div>
      ))}
    </section>
  );
}
