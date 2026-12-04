import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import type { QuestionDraft } from "@quiz/shared";
import { UIAddQuestionButton } from "../../molecules/UIAddQuestionButton/UIAddQuestionButton";
import { UICarouselControls } from "../../molecules/UICarouselControls/UICarouselControls";
import { UICarouselDots } from "../../molecules/UICarouselDots/UICarouselDots";
import { UICarouselSlot } from "../../molecules/UICarouselSlot/UICarouselSlot";
import { UIEmptyState } from "../../molecules/UIEmptyState/UIEmptyState";
import { UIQuestionCard } from "../../molecules/UIQuestionCard/UIQuestionCard";
import { UIConfirmModal } from "../UIConfirmModal/UIConfirmModal";
import {
  DRAG_CLICK_PX,
  dragProgress,
  isInteractiveTarget,
  snapSteps,
} from "../../../lib/carouselDrag";
import "./UIQuestionCarousel.scss";

/** How many cards are drawn on each side of the centre card. The stage clips any that do not fit. */
const VISIBLE_SIDE = 3;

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
 * side. Drag across the cards, click a neighbour or a dot, use the arrow keys, or the buttons.
 * The current question is tracked by id, so it stays centred when the list around it changes.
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
  // The question the editor asked to delete. Nothing is removed until they confirm.
  const [pendingId, setPendingId] = useState<string | null>(null);
  // How far the row has been dragged, in card steps, and whether that counts as a drag yet.
  const [dragSteps, setDragSteps] = useState(0);
  const [dragging, setDragging] = useState(false);
  // Where the current pointer press started, and whether it became a drag. A drag must not also
  // count as a click on the card under the pointer when it is released.
  const dragStartX = useRef<number | null>(null);
  const justDragged = useRef(false);
  // Width of the centre card when the press started. One step is this width times the step ratio.
  const dragCardWidth = useRef(0);

  if (questions.length === 0) {
    return (
      <UIEmptyState
        message={emptyMessage}
        action={disabled ? null : <UIAddQuestionButton onClick={() => setCurrentId(onAdd())} />}
      />
    );
  }

  const found = questions.findIndex((question) => question.id === currentId);
  const index = found === -1 ? 0 : found;

  function centre(target: number) {
    const question = questions[target];
    if (question) {
      setCurrentId(question.id);
    }
  }

  function handleRemove(id: string) {
    // Centre the next question, or the previous one if this was the last.
    const position = questions.findIndex((question) => question.id === id);
    const neighbour = questions[position + 1] ?? questions[position - 1];
    onRemove(id);
    setCurrentId(neighbour?.id ?? null);
    setPendingId(null);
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

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    // Presses on fields, menus, and buttons keep their own behaviour.
    if (event.button !== 0 || isInteractiveTarget(event.target)) {
      return;
    }
    // A press on the card background is a drag, not a text selection. Stopping the default here keeps
    // the browser from highlighting the card's text while the user moves the carousel.
    event.preventDefault();
    dragStartX.current = event.clientX;
    justDragged.current = false;
    dragCardWidth.current =
      event.currentTarget.querySelector<HTMLElement>(".ui-carousel-slot--current")?.offsetWidth ??
      0;
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (dragStartX.current === null) {
      return;
    }
    // The row follows the pointer one-to-one, so the drag feels like moving the cards by hand.
    const distance = event.clientX - dragStartX.current;
    setDragSteps(dragProgress(distance, dragCardWidth.current));
    setDragging(Math.abs(distance) > DRAG_CLICK_PX);
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    if (dragStartX.current === null) {
      return;
    }
    const distance = event.clientX - dragStartX.current;
    dragStartX.current = null;
    // It snaps to the nearest card.
    const steps = snapSteps(distance, dragCardWidth.current);
    if (Math.abs(distance) > DRAG_CLICK_PX) {
      justDragged.current = true;
    }
    setDragging(false);
    setDragSteps(0);
    if (steps !== 0) {
      centre(Math.min(questions.length - 1, Math.max(0, index + steps)));
    }
  }

  function handleClickCapture(event: MouseEvent<HTMLDivElement>) {
    // The click that follows a drag is part of the drag, not a request to centre a card.
    if (justDragged.current) {
      justDragged.current = false;
      event.stopPropagation();
      event.preventDefault();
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
      <div
        className={`ui-question-carousel__stage${dragging ? " is-dragging" : ""}`}
        style={{ "--carousel-steps": String(dragSteps) } as CSSProperties}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onClickCapture={handleClickCapture}
      >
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
                onDeleteRequest={() => setPendingId(question.id)}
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

      <UICarouselDots total={questions.length} current={index} onSelect={centre} />

      {disabled ? null : (
        <div className="ui-question-carousel__add">
          <UIAddQuestionButton onClick={() => setCurrentId(onAdd())} />
        </div>
      )}

      <UIConfirmModal
        open={pendingId !== null}
        title="Delete this question?"
        message="It is removed from the set when you save."
        confirmLabel="Delete"
        onConfirm={() => {
          if (pendingId !== null) handleRemove(pendingId);
        }}
        onCancel={() => setPendingId(null)}
      />
    </section>
  );
}
