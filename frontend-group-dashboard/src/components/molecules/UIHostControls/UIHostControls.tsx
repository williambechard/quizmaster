import { Button, Space } from "antd";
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
      <Space wrap>
        <Button type="primary" size="large" disabled={ended} onClick={() => onAction("next")}>
          {copy.host.nextButton}
        </Button>
        <Button size="large" disabled={ended} onClick={() => onAction(paused ? "resume" : "pause")}>
          {paused ? copy.host.resumeButton : copy.host.pauseButton}
        </Button>
        <Button danger size="large" disabled={ended} onClick={() => onAction("end")}>
          {copy.host.endButton}
        </Button>
      </Space>
    </div>
  );
}
