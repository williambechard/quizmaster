import type { ReactNode } from "react";
import "./UICarouselSlot.scss";

export interface UICarouselSlotProps {
  /** 0 for the card in the centre, -1 and -2 for cards before it, 1 and 2 for cards after it. */
  offset: number;
  /** Called when a card beside the centre is clicked, to bring it to the centre. */
  onSelect: () => void;
  children: ReactNode;
}

function positionClass(offset: number): string {
  if (offset === 0) return "current";
  return offset < 0 ? `prev-${-offset}` : `next-${offset}`;
}

/**
 * Places one card in the carousel. Only the centre card takes input and focus. Cards beside
 * it are dimmed and inert, and a click on one brings it to the centre.
 */
export function UICarouselSlot({ offset, onSelect, children }: UICarouselSlotProps) {
  const isCentre = offset === 0;
  return (
    <div
      className={`ui-carousel-slot ui-carousel-slot--${positionClass(offset)}`}
      onClick={isCentre ? undefined : onSelect}
    >
      <div className="ui-carousel-slot__content" inert={isCentre ? undefined : true}>
        {children}
      </div>
    </div>
  );
}
