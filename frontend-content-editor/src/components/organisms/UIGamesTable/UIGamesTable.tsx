import { Button, Table, Tag, type TableColumnsType } from "antd";
import { UIEmptyState } from "../../molecules/UIEmptyState/UIEmptyState";

export interface GameRow {
  id: string;
  roomCode: string;
  questionSetSlug: string;
  createdAt: string;
  finished: boolean;
}

export interface UIGamesTableProps {
  games: GameRow[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

/** Past games, newest first in the order given. Read-only. */
export function UIGamesTable({ games, selectedId, onSelect }: UIGamesTableProps) {
  if (games.length === 0) {
    return <UIEmptyState message="No games have been played yet." />;
  }

  const columns: TableColumnsType<GameRow> = [
    { title: "Room", dataIndex: "roomCode", key: "room" },
    { title: "Question set", dataIndex: "questionSetSlug", key: "set" },
    {
      title: "Started",
      key: "started",
      render: (_, game) => new Date(game.createdAt).toLocaleString(),
    },
    {
      title: "Status",
      key: "status",
      render: (_, game) => (game.finished ? <Tag>Finished</Tag> : <Tag>Not finished</Tag>),
    },
    {
      title: "",
      key: "action",
      render: (_, game) => (
        <Button
          type={selectedId === game.id ? "primary" : "default"}
          aria-pressed={selectedId === game.id}
          onClick={() => onSelect(game.id)}
        >
          View results
        </Button>
      ),
    },
  ];

  return (
    <Table<GameRow>
      rowKey="id"
      columns={columns}
      dataSource={games}
      pagination={false}
      scroll={{ x: true }}
    />
  );
}
