import type { TeamRoundScore } from "@quiz/shared";
import type {
  FlightPoint,
  PointsFlight,
} from "../components/organisms/UIPointsFlight/UIPointsFlight";

/**
 * The centre of an element relative to the container, from layout offsets summed up the
 * offsetParent chain. Layout offsets ignore CSS transforms, so an element that is still animating
 * in (for example a team entering with its entrance effect) is measured where it will settle.
 * Returns null if the element is not inside the container.
 */
function centreInContainer(container: HTMLElement, element: HTMLElement): FlightPoint | null {
  let x = element.offsetLeft;
  let y = element.offsetTop;
  let parent = element.offsetParent as HTMLElement | null;
  while (parent && parent !== container) {
    x += parent.offsetLeft;
    y += parent.offsetTop;
    parent = parent.offsetParent as HTMLElement | null;
  }
  if (parent !== container) {
    return null;
  }
  return {
    x: x + element.offsetWidth / 2,
    y: y + element.offsetHeight / 2,
  };
}

/**
 * Where the points fly on the projector. The source is the element marked `data-flight-source`
 * (the correct answer). Each team that scored gets a label that travels to its `data-flight-target`
 * (its bar track). Call this after the reveal has been laid out.
 */
export function measureFlights(container: HTMLElement, teams: TeamRoundScore[]): PointsFlight[] {
  const source = container.querySelector<HTMLElement>("[data-flight-source]");
  const from = source ? centreInContainer(container, source) : null;
  if (!from) {
    return [];
  }
  return teams.flatMap((team) => {
    const target = container.querySelector<HTMLElement>(`[data-flight-target="${team.teamId}"]`);
    const to = target ? centreInContainer(container, target) : null;
    if (!to || team.roundPoints <= 0) {
      return [];
    }
    return [
      {
        key: `team-${team.teamId}`,
        points: team.roundPoints,
        color: team.color,
        from,
        to,
      },
    ];
  });
}
