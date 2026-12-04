import type { RevealView } from "@quiz/shared";
import CountUp from "react-countup";
import copy from "@quiz/data/copy.config.json";
import "./UIRevealPanel.scss";

export interface UIRevealPanelProps {
  reveal: RevealView;
}

/** Correct answer, answer distribution, team points, and the standings at checkpoints. */
export function UIRevealPanel({ reveal }: UIRevealPanelProps) {
  const counts = Object.entries(reveal.answerCounts);
  const total = counts.reduce((sum, [, count]) => sum + count, 0);
  // Points count up from zero, unless the OS asks for reduced motion (plan 010).
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const countDuration = reduceMotion ? 0 : 1;
  return (
    <section className="ui-reveal-panel">
      <p className="ui-reveal-panel__answer">
        {copy.host.correctAnswer}: {String(reveal.correctAnswer)}
      </p>
      <ul className="ui-reveal-panel__bars">
        {counts.map(([label, count]) => (
          <li key={label} className="ui-reveal-panel__bar">
            <span className="ui-reveal-panel__label">{label}</span>
            <span className="ui-reveal-panel__track">
              <span
                className="ui-reveal-panel__fill"
                style={{ width: `${total === 0 ? 0 : Math.round((count / total) * 100)}%` }}
              />
            </span>
            <span className="ui-reveal-panel__count">{count}</span>
          </li>
        ))}
      </ul>
      <ul className="ui-reveal-panel__teams">
        {reveal.teams.map((team) => (
          <li key={team.teamId}>
            {team.name}: +<CountUp end={team.roundPoints} duration={countDuration} /> (
            <CountUp end={team.total} duration={countDuration} />)
          </li>
        ))}
      </ul>
      {reveal.standings ? (
        <ol className="ui-reveal-panel__standings">
          {reveal.standings.map((row) => (
            <li key={row.teamId}>
              #{row.rank} {row.name}: {row.total}
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
