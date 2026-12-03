import { Select, Switch, Table, type TableColumnsType } from "antd";
import { UIEmptyState } from "../../molecules/UIEmptyState/UIEmptyState";

export type EditorRoleValue = "admin" | "editor";

export interface EditorRow {
  id: string;
  email: string;
  role: EditorRoleValue;
  isActive: boolean;
}

export interface UIEditorsTableProps {
  editors: EditorRow[];
  onRoleChange: (id: string, role: EditorRoleValue) => void;
  onActiveChange: (id: string, isActive: boolean) => void;
}

const ROLE_OPTIONS = [
  { value: "editor", label: "Editor" },
  { value: "admin", label: "Admin" },
];

/** Admin list of editors. Role and access are changed in place. */
export function UIEditorsTable({ editors, onRoleChange, onActiveChange }: UIEditorsTableProps) {
  if (editors.length === 0) {
    return <UIEmptyState message="No editors yet." />;
  }

  const columns: TableColumnsType<EditorRow> = [
    { title: "Email", dataIndex: "email", key: "email" },
    {
      title: "Role",
      key: "role",
      render: (_, editor) => (
        <Select
          aria-label={`Role for ${editor.email}`}
          value={editor.role}
          options={ROLE_OPTIONS}
          onChange={(value: EditorRoleValue) => onRoleChange(editor.id, value)}
        />
      ),
    },
    {
      title: "Active",
      key: "active",
      render: (_, editor) => (
        <Switch
          aria-label={`Active for ${editor.email}`}
          checked={editor.isActive}
          checkedChildren="On"
          unCheckedChildren="Off"
          onChange={(checked) => onActiveChange(editor.id, checked)}
        />
      ),
    },
  ];

  return (
    <Table<EditorRow>
      rowKey="id"
      columns={columns}
      dataSource={editors}
      pagination={false}
      scroll={{ x: true }}
    />
  );
}
