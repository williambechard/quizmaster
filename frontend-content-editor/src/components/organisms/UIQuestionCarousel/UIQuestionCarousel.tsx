import { useState, type KeyboardEvent } from "react";
import type { QuestionDraft } from "@quiz/shared";
import { UIButton } from "../../atoms/UIButton/UIButton";
import { UICarouselControls } from "../../molecules/UICarouselControls/UICarouselControls";
import { UIEmptyState } from "../../molecules/UIEmptyState/UIEmptyState";
import { UIQuestionCard } from "../../molecules/UIQuestionCard/UIQuestionCard";
import "./UIQuestionCarousel.scss";

export interface UIQuestionCarouselProps {
  /** The questions to page through. The caller decides which ones (all, or search matches). */
  questions: QuestionDraft[];
  disabled: boolean;
  /** Shown when there are no questions to page through. */
  emptyMessage: string;
  onChange: (question: QuestionDraft) => void;
  /** Appends a blank question and returns its id, so the carousel can show it. */
  onAdd: () => string;
  onRemove: (id: string) => void;
}

/**
 * One question at a time, with previous and next, arrow keys, and add and delete. The current
 * question is tracked by id, so it stays in view when the list around it changes.
 */
export function UIQuestionCarousel({
  questions,
  disabled,
  emptyMessage,
  onChange,
  onAdd,
  onRemove,
}: UIQuestionCarouselProps) {
  const [currentId, setCurrentId] = useState<string | null>(null);

  if (questions.length === 0) {
    return (
      <UIEmptyState
        message={emptyMessage}
        action={
          disabled ? null : (
            <UIButton variant="primary" onClick={() => setCurrentId(onAdd())}>
              + Add question
            </UIButton>
          )
        }
      />
    );
  }

  const found = questions.findIndex((question) => question.id === currentId);
  const index = found === -1 ? 0 : found;
  const current = questions[index] as QuestionDraft;

  function go(delta: number) {
    const target = questions[index + delta];
    if (target) {
      setCurrentId(target.id);
    }
  }

  function handleRemove() {
    // Move to the next question, or the previous one if this was the last.
    const neighbour = questions[index + 1] ?? questions[index - 1];
    onRemove(current.id);
    setCurrentId(neighbour?.id ?? null);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    // Arrow keys page the carousel only when the carousel itself has focus. Inside a field
    // they move the text cursor as usual.
    if (event.target !== event.currentTarget) {
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      go(1);
    }
  }

  return (
    <section
      className="ui-question-carousel"
      aria-label="Questions"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <UIQuestionCard
        key={current.id}
        question={current}
        disabled={disabled}
        onChange={onChange}
        onRemove={handleRemove}
      />
      <UICarouselControls
        position={index + 1}
        total={questions.length}
        onPrevious={() => go(-1)}
        onNext={() => go(1)}
      />
      {disabled ? null : (
        <div className="ui-question-carousel__add">
          <UIButton onClick={() => setCurrentId(onAdd())}>+ Add question</UIButton>
        </div>
      )}
    </section>
  );
}
