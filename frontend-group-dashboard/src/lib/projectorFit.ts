// Keeps the projector's question on screen. A long question makes the question panel taller, which
// squeezes the team bars out of view. This shrinks the question text until the content fits.

/** The question text's normal size on the projector, in rem (matches $font-size-display). */
export const QUESTION_MAX_REM = 4.5;

/**
 * The smallest the question text may shrink to, in rem. Below this the text stops shrinking, and a
 * very long question can still crowd the team bars.
 */
export const QUESTION_MIN_REM = 2;

/** One step of shrinking, in rem. */
const STEP_REM = 0.125;

/**
 * Set on the stage when even the smallest question does not leave room for the team bars. The bars
 * then sit on the bottom edge and cover the answers, instead of being squeezed off the screen.
 */
export const TEAMS_OVERLAY_CLASS = "projector-stage--teams-overlay";

/** A region overflows when its content is taller than the region, so something is cut off or squeezed. */
function overflows(element: Element): boolean {
  return element.scrollHeight > element.clientHeight + 1;
}

/**
 * Shrinks the question text on the projector stage until the content column and the team bars fit.
 * If the smallest size still does not fit, the team bars move to the bottom edge over the answers.
 * The stage is laid out at a fixed size and scaled, and scroll and client heights are in those
 * unscaled pixels, so the result does not depend on the window size.
 */
export function fitProjectorQuestion(stage: HTMLElement): void {
  stage.classList.remove(TEAMS_OVERLAY_CLASS);
  const text = stage.querySelector<HTMLElement>(".ui-question-panel__text");
  if (!text) {
    return;
  }
  const regions = [
    stage.querySelector(".projector-content"),
    stage.querySelector(".ui-team-bars"),
  ].filter((region): region is Element => region !== null);
  const fits = () => regions.every((region) => !overflows(region));

  let size = QUESTION_MAX_REM;
  text.style.fontSize = `${size}rem`;
  while (!fits() && size > QUESTION_MIN_REM) {
    size = Math.max(QUESTION_MIN_REM, size - STEP_REM);
    text.style.fontSize = `${size}rem`;
  }
  if (!fits()) {
    stage.classList.add(TEAMS_OVERLAY_CLASS);
  }
}
