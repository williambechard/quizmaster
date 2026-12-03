import { Empty } from "antd";
import type { ReactNode } from "react";
import "./UIEmptyState.scss";

export interface UIEmptyStateProps {
  message: string;
  action?: ReactNode;
}

/** Shown in place of a list when it has no items yet. */
export function UIEmptyState({ message, action }: UIEmptyStateProps) {
  return (
    <div className="ui-empty-state">
      <Empty description={message}>{action}</Empty>
    </div>
  );
}
