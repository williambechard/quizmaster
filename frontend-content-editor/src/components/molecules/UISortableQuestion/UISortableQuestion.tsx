import { useSortable } from "@dnd-kit/sortable";
import type { QuestionDraft } from "@quiz/shared";
import { UIQuestionCard } from "../UIQuestionCard/UIQuestionCard";
import "./UISortableQuestion.scss";

export interface UISortableQuestionProps {
  id: string;
  number: number;
  question: QuestionDraft;
  disabled: boolean;
  onChange: (question: QuestionDraft) => void;
  onRemove: () => void;
}

/**
 * A question card that can be dragged. The position inline style comes from dnd-kit at runtime,
 * so it is the one documented exception to the no-inline-style rule (design/09, rule 3).
 */
export function UISortableQuestion({
  id,
  number,
  question,
  disabled,
  onChange,
  onRemove,
}: UISortableQuestionProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });

  const reduceMotion =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const style = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    transition: reduceMotion ? undefined : transition,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`ui-sortable-question${isDragging ? " ui-sortable-question--dragging" : ""}`}
    >
      <UIQuestionCard
        number={number}
        question={question}
        disabled={disabled}
        onChange={onChange}
        onRemove={onRemove}
        dragHandle={{ setActivatorNodeRef, attributes, listeners }}
      />
    </li>
  );
}
