import { useState, type KeyboardEvent } from "react";
import type { QuestionDraft } from "@quiz/shared";
import { UIButton } from "../../atoms/UIButton/UIButton";
import { UICarouselControls } from "../../molecules/UICarouselControls/UICarouselControls";
import { UICarouselSlot } from "../../molecules/UICarouselSlot/UICarouselSlot";
import { UIEmptyState } from "../../molecules/UIEmptyState/UIEmptyState";
import { UIQuestionCard } from "../../molecules/UIQuestionCard/UIQuestionCard";
import "./UIQuestionCarousel.scss";

/** How many cards are drawn on each side of the centre card. */
const VISIBLE_SIDE = 2;

export interface UIQuestionCarouselProps {
  /** The questions to page through. The caller decides which ones (all, or search matches). */
  questions: QuestionDraft[];
  disabled: boolean;
  /** Shown when there are no questions to page through. */
  emptyMessage: string;
  onChange: (question: QuestionDraft) => void;
  /** Appends a blank question and returns its id, so the carousel can centre it. */
  onAdd: () => string;
  onRemove: (id: string) => void;
}

/**
 * A carousel: the current question sits in the centre and its neighbours are visible on either
 * side. Arrow keys, the controls below, and clicks on a neighbour move between questions. The
 * current question is tracked by id, so it stays centred when the list around it changes.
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

  function centre(target: number) {
    const question = questions[target];
    if (question) {
      setCurrentId(question.id);
    }
  }

  function handleRemove() {
    // Centre the next question, or the previous one if this was the last.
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
      centre(index - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      centre(index + 1);
    }
  }

  // Only the cards near the centre are drawn. Each keeps its id as its key.
  const first = Math.max(0, index - VISIBLE_SIDE);
  const last = Math.min(questions.length - 1, index + VISIBLE_SIDE);
  const visible = questions.slice(first, last + 1);

  return (
    <section
      className="ui-question-carousel"
      aria-label="Questions"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <div className="ui-question-carousel__stage">
        {visible.map((question, offset) => {
          const position = first + offset;
          return (
            <UICarouselSlot
              key={question.id}
              offset={position - index}
              onSelect={() => centre(position)}
            >
              <UIQuestionCard
                question={question}
                disabled={disabled}
                onChange={onChange}
                onRemove={handleRemove}
              />
            </UICarouselSlot>
          );
        })}
      </div>

      <UICarouselControls
        position={index + 1}
        total={questions.length}
        onPrevious={() => centre(index - 1)}
        onNext={() => centre(index + 1)}
      />

      {disabled ? null : (
        <div className="ui-question-carousel__add">
          <UIButton onClick={() => setCurrentId(onAdd())}>+ Add question</UIButton>
        </div>
      )}
    </section>
  );
}
