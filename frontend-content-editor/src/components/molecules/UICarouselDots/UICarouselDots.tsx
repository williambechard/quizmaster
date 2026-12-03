import "./UICarouselDots.scss";

/** Dots beyond this distance from the centre all draw at the smallest size. */
const FARTHEST_SIZE_STEP = 3;

export interface UICarouselDotsProps {
  total: number;
  /** Index of the question in the centre. */
  current: number;
  onSelect: (index: number) => void;
}

/**
 * One dot per question. The centre dot is the largest, and dots shrink with distance from it,
 * so the position in the set reads at a glance.
 */
export function UICarouselDots({ total, current, onSelect }: UICarouselDotsProps) {
  return (
    <div className="ui-carousel-dots" role="group" aria-label="Choose a question">
      {Array.from({ length: total }, (_, index) => {
        const isCurrent = index === current;
        const distance = Math.min(Math.abs(index - current), FARTHEST_SIZE_STEP);
        const classes = [
          "ui-carousel-dots__item",
          `ui-carousel-dots__item--distance-${distance}`,
          isCurrent ? "ui-carousel-dots__item--current" : "",
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <button
            key={index}
            type="button"
            className={classes}
            aria-label={`Go to question ${index + 1}`}
            aria-current={isCurrent ? "true" : undefined}
            onClick={() => onSelect(index)}
          >
            <span className="ui-carousel-dots__dot" />
          </button>
        );
      })}
    </div>
  );
}
