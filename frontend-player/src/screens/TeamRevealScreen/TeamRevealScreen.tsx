import type { TeamAssignment } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { UITeamEmblem } from "@quiz/ui";
import "./TeamRevealScreen.scss";

export interface TeamRevealScreenProps {
  assignment: TeamAssignment;
}

/**
 * Shown when the host starts the game: the player's team, large, before the countdown begins.
 */
export function TeamRevealScreen({ assignment }: TeamRevealScreenProps) {
  return (
    <main className="team-reveal-screen" data-team={assignment.color}>
      <p className="team-reveal-screen__label">{copy.game.teamReveal}</p>
      <UITeamEmblem emblem={assignment.emblem} color={assignment.color} size="12rem" />
      <h1 className="team-reveal-screen__name">{assignment.name}</h1>
    </main>
  );
}
