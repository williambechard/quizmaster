/**
 * Carousel step ratio, shared by the carousel and its drag rules. One card step moves the carousel
 * this share of the centre card width. It must equal `$size-carousel-shift` in
 * styles/tokens/_size.scss. carouselMetrics.test.ts checks that.
 */
export const CAROUSEL_STEP_RATIO = 0.75;
