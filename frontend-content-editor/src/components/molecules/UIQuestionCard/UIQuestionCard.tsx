import { HolderOutlined } from "@ant-design/icons";
import type { DraggableAttributes, DraggableSyntheticListeners } from "@dnd-kit/core";
import { Card, Tag } from "antd";
import type { QuestionDraft } from "@quiz/shared";
import { QUESTION_TYPE_LABELS } from "../../../lib/questionDraft";
import { UIButton } from "../../atoms/UIButton/UIButton";
import { UIQuestionFields } from "../UIQuestionFields/UIQuestionFields";
import "./UIQuestionCard.scss";

/** Props from the sortable list that make this card draggable. */
export interface DragHandleProps {
  setActivatorNodeRef: (element: HTMLElement | null) => void;
  attributes: DraggableAttributes;
  listeners: DraggableSyntheticListeners | undefined;
}

export interface UIQuestionCardProps {
  number: number;
  question: QuestionDraft;
  disabled: boolean;
  onChange: (question: QuestionDraft) => void;
  onRemove: () => void;
  dragHandle?: DragHandleProps;
}

interface DragHandleButtonProps extends DragHandleProps {
  number: number;
  disabled: boolean;
}

/** The grip button. Kept separate so the sortable props are not read in the card's own render. */
function DragHandleButton({
  setActivatorNodeRef,
  attributes,
  listeners,
  number,
  disabled,
}: DragHandleButtonProps) {
  return (
    <button
      type="button"
      ref={setActivatorNodeRef}
      {...attributes}
      {...listeners}
      className="ui-question-card__handle"
      aria-label={`Drag question ${number} to reorder`}
      disabled={disabled}
    >
      <HolderOutlined />
    </button>
  );
}

/** One question in the set editor: a drag handle, its fields, and a remove action. */
export function UIQuestionCard({
  number,
  question,
  disabled,
  onChange,
  onRemove,
  dragHandle,
}: UIQuestionCardProps) {
  const title = (
    <span className="ui-question-card__title">
      {dragHandle ? <DragHandleButton {...dragHandle} number={number} disabled={disabled} /> : null}
      <span>Question {number}</span>
    </span>
  );

  return (
    <Card
      className="ui-question-card"
      title={title}
      extra={<Tag>{QUESTION_TYPE_LABELS[question.type]}</Tag>}
    >
      <UIQuestionFields question={question} disabled={disabled} onChange={onChange} />
      <div className="ui-question-card__footer">
        <UIButton
          variant="link"
          disabled={disabled}
          onClick={onRemove}
          aria-label={`Remove question ${number}`}
        >
          Remove question
        </UIButton>
      </div>
    </Card>
  );
}
