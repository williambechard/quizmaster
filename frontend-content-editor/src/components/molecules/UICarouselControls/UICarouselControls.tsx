import { UIButton } from "../../atoms/UIButton/UIButton";
import "./UICarouselControls.scss";

export interface UICarouselControlsProps {
  /** Position of the question on screen, counted from 1. */
  position: number;
  total: number;
  onPrevious: () => void;
  onNext: () => void;
}

/** Previous and next buttons with a counter, such as "3 of 12". */
export function UICarouselControls({
  position,
  total,
  onPrevious,
  onNext,
}: UICarouselControlsProps) {
  return (
    <div className="ui-carousel-controls">
      <UIButton onClick={onPrevious} disabled={position <= 1} aria-label="Previous question">
        Previous
      </UIButton>
      <span className="ui-carousel-controls__counter" aria-live="polite">
        {position} of {total}
      </span>
      <UIButton onClick={onNext} disabled={position >= total} aria-label="Next question">
        Next
      </UIButton>
    </div>
  );
}
