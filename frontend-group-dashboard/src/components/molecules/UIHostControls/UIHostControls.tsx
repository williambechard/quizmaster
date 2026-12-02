import copy from "@quiz/data/copy.config.json";
import "./UIHostControls.scss";

export interface UIHostControlsProps {
  paused: boolean;
  ended: boolean;
  onAction: (action: "next" | "pause" | "resume" | "end") => void;
}

/** Game controls for the host: next, pause or resume, and end. */
export function UIHostControls({ paused, ended, onAction }: UIHostControlsProps) {
  return (
    <div className="ui-host-controls" role="group" aria-label={copy.host.lobbyTitle}>
      <button
        className="ui-host-controls__button"
        type="button"
        disabled={ended}
        onClick={() => onAction("next")}
      >
        {copy.host.nextButton}
      </button>
      <button
        className="ui-host-controls__button"
        type="button"
        disabled={ended}
        onClick={() => onAction(paused ? "resume" : "pause")}
      >
        {paused ? copy.host.resumeButton : copy.host.pauseButton}
      </button>
      <button
        className="ui-host-controls__button ui-host-controls__button--danger"
        type="button"
        disabled={ended}
        onClick={() => onAction("end")}
      >
        {copy.host.endButton}
      </button>
    </div>
  );
}
