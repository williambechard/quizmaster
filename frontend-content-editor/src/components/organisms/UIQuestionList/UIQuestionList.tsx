import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import type { QuestionDraft } from "@quiz/shared";
import { newQuestion } from "../../../lib/questionDraft";
import { UIButton } from "../../atoms/UIButton/UIButton";
import { UISortableQuestion } from "../../molecules/UISortableQuestion/UISortableQuestion";
import "./UIQuestionList.scss";

export interface UIQuestionListProps {
  questions: QuestionDraft[];
  disabled: boolean;
  onChange: (questions: QuestionDraft[]) => void;
}

/** The ordered questions of a set. Drag to reorder, with the keyboard or a pointer. */
export function UIQuestionList({ questions, disabled, onChange }: UIQuestionListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }
    const from = questions.findIndex((question) => question.id === active.id);
    const to = questions.findIndex((question) => question.id === over.id);
    if (from < 0 || to < 0) {
      return;
    }
    onChange(arrayMove(questions, from, to));
  }

  return (
    <div className="ui-question-list">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext
          items={questions.map((question) => question.id)}
          strategy={verticalListSortingStrategy}
        >
          <ol className="ui-question-list__items">
            {questions.map((question, index) => (
              <UISortableQuestion
                key={question.id}
                id={question.id}
                number={index + 1}
                question={question}
                disabled={disabled}
                onChange={(next) =>
                  onChange(
                    questions.map((current, position) => (position === index ? next : current)),
                  )
                }
                onRemove={() => onChange(questions.filter((_, position) => position !== index))}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>

      {disabled ? null : (
        <UIButton onClick={() => onChange([...questions, newQuestion("true_false")])}>
          Add question
        </UIButton>
      )}
    </div>
  );
}
