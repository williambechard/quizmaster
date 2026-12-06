import type { PlayerStanding, StandingRow } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { UITeamEmblem } from "@quiz/ui";
import "./UIPlayerLeaderboard.scss";

export interface UIPlayerLeaderboardProps {
  /** Every player, highest total first. */
  players: PlayerStanding[];
  /** The teams, used for each player's team icon. */
  teams: StandingRow[];
}

/**
 * The individual standings at the end of the game: rank, the player's team icon, and the player's
 * name. It scrolls within its space if there are many players.
 */
export function UIPlayerLeaderboard({ players, teams }: UIPlayerLeaderboardProps) {
  return (
    <section className="ui-player-leaderboard">
      <div className="ui-player-leaderboard__header" aria-hidden="true">
        <span>#</span>
        <span />
        <span>{copy.leaderboard.player}</span>
      </div>
      <ol className="ui-player-leaderboard__list">
        {players.map((player, index) => {
          const team = teams.find((candidate) => candidate.teamId === player.teamId);
          return (
            <li key={`${player.displayName}-${index}`} className="ui-player-leaderboard__row">
              <span className="ui-player-leaderboard__rank">{index + 1}</span>
              {team ? (
                <UITeamEmblem emblem={team.emblem} color={team.color} size="2.5rem" />
              ) : (
                <span />
              )}
              <span className="ui-player-leaderboard__name">{player.displayName}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
