// Pointer rules for dragging through the question carousel. Pure, so they are tested directly.

/** How far, in pixels, a drag must travel before it moves the carousel to another card. */
export const DRAG_THRESHOLD_PX = 40;

/**
 * Turns a horizontal drag into a step. Dragging left (negative distance) shows the next card,
 * dragging right shows the previous one. Shorter drags do nothing, so a click still works.
 */
export function dragStep(distancePx: number, threshold: number = DRAG_THRESHOLD_PX): -1 | 0 | 1 {
  if (distancePx <= -threshold) return 1;
  if (distancePx >= threshold) return -1;
  return 0;
}

const INTERACTIVE_SELECTOR =
  "input, textarea, select, button, a, [role='combobox'], [role='radio'], .ant-select, .ant-input-number, .ant-radio-wrapper, .ant-segmented";

/** True when a pointer press starts on a control that needs its own behaviour (typing, picking). */
export function isInteractiveTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(INTERACTIVE_SELECTOR) !== null;
}
