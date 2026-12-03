import { Table, type TableColumnsType } from "antd";

export interface TeamResultRow {
  teamName: string;
  finalRank: number;
  teamPoints: number;
}

export interface PlayerResultRow {
  displayName: string;
  points: number;
  correctCount: number;
  bestStreak: number;
}

export interface UIGameResultsProps {
  teams: TeamResultRow[];
  players: PlayerResultRow[];
}

const TEAM_COLUMNS: TableColumnsType<TeamResultRow> = [
  { title: "Rank", dataIndex: "finalRank", key: "rank" },
  { title: "Team", dataIndex: "teamName", key: "team" },
  { title: "Points", dataIndex: "teamPoints", key: "points" },
];

const PLAYER_COLUMNS: TableColumnsType<PlayerResultRow> = [
  { title: "Name", dataIndex: "displayName", key: "name" },
  { title: "Points", dataIndex: "points", key: "points" },
  { title: "Correct", dataIndex: "correctCount", key: "correct" },
  { title: "Best streak", dataIndex: "bestStreak", key: "streak" },
];

/** Team and player totals for one game. Read-only. */
export function UIGameResults({ teams, players }: UIGameResultsProps) {
  return (
    <section>
      <h2>Teams</h2>
      <Table<TeamResultRow>
        rowKey="teamName"
        columns={TEAM_COLUMNS}
        dataSource={teams}
        pagination={false}
        scroll={{ x: true }}
      />
      <h2>Players</h2>
      <Table<PlayerResultRow>
        rowKey={(player) => player.displayName}
        columns={PLAYER_COLUMNS}
        dataSource={players}
        pagination={false}
        scroll={{ x: true }}
      />
    </section>
  );
}
