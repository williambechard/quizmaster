import { describe, expect, it } from "vitest";
import { backgroundConfig, shuffledOrder, themedOptions } from "./backgroundCycle";
import { contrastRatio } from "./themeContrast";

const WHITE_TEXT = "#ffffff";

describe("shuffledOrder", () => {
  it("shows every item exactly once", () => {
    const order = shuffledOrder(7, -1, Math.random);
    expect([...order].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("does not start with the item shown last", () => {
    for (let trial = 0; trial < 50; trial += 1) {
      expect(shuffledOrder(5, 2, Math.random)[0]).not.toBe(2);
    }
  });
});

describe("palette contrast", () => {
  it.each(backgroundConfig.palettes.map((palette) => [palette.id, palette] as const))(
    "%s keeps white text readable on its base and glow (4.5:1 or more)",
    (_id, palette) => {
      expect(contrastRatio(WHITE_TEXT, palette.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(WHITE_TEXT, palette.glow)).toBeGreaterThanOrEqual(4.5);
    },
  );
});

describe("themedOptions", () => {
  it("applies the palette's base and particle colours to a preset", () => {
    const preset = backgroundConfig.backgrounds[0];
    const palette = backgroundConfig.palettes[1];
    if (!preset || !palette) throw new Error("config missing");
    const options = themedOptions(preset, palette) as {
      background: { color: { value: string } };
      particles: { color: { value: string[] } };
    };
    expect(options.background.color.value).toBe(palette.background);
    expect(options.particles.color.value).toEqual(palette.particles);
  });
});
