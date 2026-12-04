import { Button, Space, Tag, Typography } from "antd";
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
      <Space className="ui-player-row__body" wrap>
        <Typography.Text strong>{displayName}</Typography.Text>
        {teamName ? <Tag>{teamName}</Tag> : null}
        <Typography.Text type="secondary">
          <time dateTime={joinedAt}>{joinedTime}</time>
        </Typography.Text>
        {connected ? null : <Tag color="default">offline</Tag>}
      </Space>
      <Button type="link" danger onClick={onRemove}>
        {copy.host.removeButton}
      </Button>
    </li>
  );
}
