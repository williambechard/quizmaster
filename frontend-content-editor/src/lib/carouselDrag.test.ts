import { describe, expect, it } from "vitest";
import { dragStep, isInteractiveTarget } from "./carouselDrag";

describe("dragStep", () => {
  it("moves to the next card when dragged far to the left", () => {
    expect(dragStep(-80)).toBe(1);
  });

  it("moves to the previous card when dragged far to the right", () => {
    expect(dragStep(80)).toBe(-1);
  });

  it("does nothing for a short drag, so clicks still work", () => {
    expect(dragStep(10)).toBe(0);
    expect(dragStep(-10)).toBe(0);
  });

  it("counts a drag exactly at the threshold", () => {
    expect(dragStep(-40, 40)).toBe(1);
  });
});

describe("isInteractiveTarget", () => {
  it("is true for a text field and for a select", () => {
    const input = document.createElement("input");
    const select = document.createElement("div");
    select.className = "ant-select";
    expect(isInteractiveTarget(input)).toBe(true);
    expect(isInteractiveTarget(select)).toBe(true);
  });

  it("is false for the card background and for nothing", () => {
    const background = document.createElement("div");
    expect(isInteractiveTarget(background)).toBe(false);
    expect(isInteractiveTarget(null)).toBe(false);
  });
});
