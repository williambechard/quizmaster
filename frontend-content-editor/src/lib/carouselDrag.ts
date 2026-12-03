// Pointer rules for dragging through the question carousel. Pure, so they are tested directly.
import { CAROUSEL_STEP_RATIO } from "@quiz/ui";

/** Pixels a press must move before it counts as a drag rather than a click. */
export const DRAG_CLICK_PX = 5;

/**
 * Turns a drag into whole card steps, rounded to the nearest card. Dragging left (negative
 * distance) moves to the next card, dragging right moves to the previous one. A drag shorter
 * than half a step moves nothing, so the carousel snaps back.
 */
export function snapSteps(distancePx: number, cardWidthPx: number): number {
  if (cardWidthPx <= 0) {
    return 0;
  }
  const stepPx = cardWidthPx * CAROUSEL_STEP_RATIO;
  // `|| 0` turns -0 into 0.
  return -Math.round(distancePx / stepPx) || 0;
}

const INTERACTIVE_SELECTOR =
  "input, textarea, select, button, a, [role='combobox'], [role='radio'], .ant-select, .ant-input-number, .ant-radio-wrapper, .ant-segmented";

/** True when a pointer press starts on a control that needs its own behaviour (typing, picking). */
export function isInteractiveTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(INTERACTIVE_SELECTOR) !== null;
}
