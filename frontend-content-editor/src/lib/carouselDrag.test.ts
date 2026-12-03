import { describe, expect, it } from "vitest";
import { dragProgress, isInteractiveTarget, snapSteps } from "./carouselDrag";

// A card 400px wide steps 300px per card at the 0.75 ratio.
const CARD = 400;

describe("dragProgress", () => {
  it("measures the drag in card steps", () => {
    expect(dragProgress(-150, CARD)).toBe(-0.5);
    expect(dragProgress(300, CARD)).toBe(1);
  });

  it("is zero when the card width is unknown", () => {
    expect(dragProgress(-150, 0)).toBe(0);
  });
});

describe("snapSteps", () => {
  it("moves one card when dragged left by most of a step", () => {
    expect(snapSteps(-200, CARD)).toBe(1);
  });

  it("moves one card to the previous when dragged right", () => {
    expect(snapSteps(200, CARD)).toBe(-1);
  });

  it("moves two cards for a drag of about two steps", () => {
    expect(snapSteps(-600, CARD)).toBe(2);
  });

  it("moves nothing for a drag shorter than half a step, so the carousel snaps back", () => {
    expect(snapSteps(-100, CARD)).toBe(0);
    expect(snapSteps(40, CARD)).toBe(0);
  });

  it("moves nothing when the card width is unknown", () => {
    expect(snapSteps(-300, 0)).toBe(0);
  });

  it("returns 0, not -0, for a short drag to the right", () => {
    expect(Object.is(snapSteps(10, CARD), 0)).toBe(true);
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
