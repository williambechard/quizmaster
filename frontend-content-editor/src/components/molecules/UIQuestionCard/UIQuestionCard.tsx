import { CloseOutlined } from "@ant-design/icons";
import { Card, Tag } from "antd";
import type { QuestionDraft } from "@quiz/shared";
import { QUESTION_TYPE_LABELS } from "../../../lib/questionDraft";
import { UICircleButton } from "../../atoms/UICircleButton/UICircleButton";
import { UIQuestionFields } from "../UIQuestionFields/UIQuestionFields";
import "./UIQuestionCard.scss";

export interface UIQuestionCardProps {
  question: QuestionDraft;
  disabled: boolean;
  onChange: (question: QuestionDraft) => void;
  /** Asks to delete this question. The caller confirms before anything is removed. */
  onDeleteRequest: () => void;
}

/**
 * One question: its type, its fields, and a round X to delete it. Every card has the same height
 * (plan 008), and long option lists scroll inside the card.
 */
export function UIQuestionCard({
  question,
  disabled,
  onChange,
  onDeleteRequest,
}: UIQuestionCardProps) {
  return (
    <Card
      className="ui-question-card"
      title="Question"
      extra={
        <span className="ui-question-card__extra">
          <Tag>{QUESTION_TYPE_LABELS[question.type]}</Tag>
          <UICircleButton
            label="Delete question"
            tone="danger"
            disabled={disabled}
            onClick={onDeleteRequest}
          >
            <CloseOutlined />
          </UICircleButton>
        </span>
      }
    >
      <UIQuestionFields question={question} disabled={disabled} onChange={onChange} />
    </Card>
  );
}
