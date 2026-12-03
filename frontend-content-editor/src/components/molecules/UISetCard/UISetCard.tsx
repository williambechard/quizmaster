import { Card } from "antd";
import type { ReactNode } from "react";
import { UIStatusTag } from "../../atoms/UIStatusTag/UIStatusTag";
import "./UISetCard.scss";

export interface UISetCardProps {
  title: string;
  slug: string;
  live: boolean;
  questionCount: number;
  ownerLabel: string;
  actions: ReactNode;
}

/** One question set in the sets list: its name, status, size, owner, and actions. */
export function UISetCard({
  title,
  slug,
  live,
  questionCount,
  ownerLabel,
  actions,
}: UISetCardProps) {
  return (
    <Card className="ui-set-card" size="small" hoverable>
      <div className="ui-set-card__header">
        <h2 className="ui-set-card__title">{title}</h2>
        <UIStatusTag live={live} />
      </div>
      <p className="ui-set-card__meta">
        Short name: <code>{slug}</code> · {questionCount}{" "}
        {questionCount === 1 ? "question" : "questions"} · Owner: {ownerLabel}
      </p>
      <div className="ui-set-card__actions">{actions}</div>
    </Card>
  );
}
