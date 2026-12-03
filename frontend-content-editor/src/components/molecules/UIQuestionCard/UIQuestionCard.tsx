import { Card, Tag } from "antd";
import type { QuestionDraft } from "@quiz/shared";
import { QUESTION_TYPE_LABELS } from "../../../lib/questionDraft";
import { UIButton } from "../../atoms/UIButton/UIButton";
import { UIQuestionFields } from "../UIQuestionFields/UIQuestionFields";
import "./UIQuestionCard.scss";

export interface UIQuestionCardProps {
  question: QuestionDraft;
  disabled: boolean;
  onChange: (question: QuestionDraft) => void;
  onRemove: () => void;
}

/** One question: its fields and a remove action. Questions have no numbers (plan 007). */
export function UIQuestionCard({ question, disabled, onChange, onRemove }: UIQuestionCardProps) {
  return (
    <Card
      className="ui-question-card"
      title="Question"
      extra={<Tag>{QUESTION_TYPE_LABELS[question.type]}</Tag>}
    >
      <UIQuestionFields question={question} disabled={disabled} onChange={onChange} />
      <div className="ui-question-card__footer">
        <UIButton variant="link" disabled={disabled} onClick={onRemove}>
          Delete question
        </UIButton>
      </div>
    </Card>
  );
}
