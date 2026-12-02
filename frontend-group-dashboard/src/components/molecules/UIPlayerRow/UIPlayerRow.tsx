import copy from "@quiz/data/copy.config.json";
import "./UIPlayerRow.scss";

export interface UIPlayerRowProps {
  displayName: string;
  teamName: string;
  joinedAt: string;
  connected: boolean;
  onRemove: () => void;
}

/** One player in the lobby list, with the join time the host uses to spot a rogue user. */
export function UIPlayerRow({
  displayName,
  teamName,
  joinedAt,
  connected,
  onRemove,
}: UIPlayerRowProps) {
  const joinedTime = new Date(joinedAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  return (
    <li className="ui-player-row" data-connected={connected ? "yes" : "no"}>
      <span className="ui-player-row__name">{displayName}</span>
      <span className="ui-player-row__team">{teamName}</span>
      <time className="ui-player-row__time" dateTime={joinedAt}>
        {joinedTime}
      </time>
      <button className="ui-player-row__remove" type="button" onClick={onRemove}>
        {copy.host.removeButton}
      </button>
    </li>
  );
}
