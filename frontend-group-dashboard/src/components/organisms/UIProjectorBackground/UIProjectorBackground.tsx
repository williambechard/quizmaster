import { useMemo, type CSSProperties } from "react";
import Particles, { ParticlesProvider } from "@tsparticles/react";
import { loadSlim } from "@tsparticles/slim";
import { loadAmbientPreset } from "@tsparticles/preset-ambient";
import { loadBigCirclesPreset } from "@tsparticles/preset-big-circles";
import { loadHyperspacePreset } from "@tsparticles/preset-hyperspace";
import { loadMeteorsPreset } from "@tsparticles/preset-meteors";
import { loadSnowPreset } from "@tsparticles/preset-snow";
import { loadSquaresPreset } from "@tsparticles/preset-squares";
import { loadStarsPreset } from "@tsparticles/preset-stars";
import { loadTrianglesPreset } from "@tsparticles/preset-triangles";
import type { Engine, ISourceOptions } from "@tsparticles/engine";
import { backgroundConfig, themedOptions, useStepIndex } from "../../../lib/backgroundCycle";
import "./UIProjectorBackground.scss";

/**
 * Loads the slim tsparticles build (MIT) and the official presets that the background config can
 * name in its `preset` option. A preset must be loaded here before a background uses it.
 */
async function initEngine(engine: Engine): Promise<void> {
  await loadSlim(engine);
  await Promise.all([
    loadAmbientPreset(engine),
    loadBigCirclesPreset(engine),
    loadHyperspacePreset(engine),
    loadMeteorsPreset(engine),
    loadSnowPreset(engine),
    loadSquaresPreset(engine),
    loadStarsPreset(engine),
    loadTrianglesPreset(engine),
  ]);
}

export interface UIProjectorBackgroundProps {
  /** Changes once per question (the round's deadline). Each change picks the next background and palette. */
  step: number;
}

/**
 * Slim slanted bars on one edge of the screen, in the palette's accent color. Decoration only: they
 * are hidden from assistive tech and ignore the pointer. The CSS hides them unless the screen is
 * at least the projector width and 16:9 or wider.
 */
const EDGE_BARS: { offset: string; width: string }[] = [
  // Outermost: a solid band from past the screen edge to its inner line, so it fills the margin.
  { offset: "-10vw", width: "11vw" },
  { offset: "1.6vw", width: "0.4vw" },
  { offset: "2.6vw", width: "0.2vw" },
];

function EdgeBars({ side }: { side: "left" | "right" }) {
  return (
    <div
      className={`ui-projector-backdrop__bars ui-projector-backdrop__bars--${side}`}
      aria-hidden="true"
    >
      {EDGE_BARS.map((bar) => (
        <span
          key={bar.offset}
          className="ui-projector-backdrop__bar"
          style={{ [side]: bar.offset, width: bar.width } as CSSProperties}
        />
      ))}
    </div>
  );
}

/**
 * The projector's backdrop: a breathing gradient glow and an animated particle effect. Each question
 * gets the next background and the next colour palette, in random order with no repeats until all
 * have shown. With reduced motion on, the glow stays still and the particles are not drawn.
 */
export function UIProjectorBackground({ step }: UIProjectorBackgroundProps) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const presetIndex = useStepIndex(
    backgroundConfig.backgrounds.length,
    step,
    Math.random,
    backgroundConfig.order === "sequential",
  );
  const paletteIndex = useStepIndex(backgroundConfig.palettes.length, step);
  const preset = backgroundConfig.backgrounds[presetIndex];
  const palette = backgroundConfig.palettes[paletteIndex];
  // Memoised: the projector re-renders on every flash of the reveal, and new option objects would
  // make tsparticles rebuild the particle field, moving it. Options change only with the preset or palette.
  const options = useMemo(
    () => (preset && palette ? (themedOptions(preset, palette) as ISourceOptions) : null),
    [preset, palette],
  );
  if (!preset || !palette || !options) {
    return <div className="ui-projector-backdrop" aria-hidden="true" />;
  }
  const style = {
    "--backdrop-base": palette.background,
    "--backdrop-glow": palette.glow,
    "--backdrop-accent": palette.particles[0],
    "--backdrop-breathe": `${backgroundConfig.breatheSeconds}s`,
  } as CSSProperties;
  return (
    <div className="ui-projector-backdrop" aria-hidden="true" style={style}>
      {/* Keyed by palette, so each new palette fades its glow in. */}
      <div key={palette.id} className="ui-projector-backdrop__glow" />
      {reduceMotion ? null : (
        <ParticlesProvider init={initEngine}>
          {/* Keyed by background and palette, so each change starts from a clean canvas. */}
          <Particles
            key={`${preset.id}-${palette.id}`}
            id={`projector-background-${preset.id}-${palette.id}`}
            className="ui-projector-backdrop__particles"
            options={options}
          />
        </ParticlesProvider>
      )}
      {/* After the particle canvas, so the bars are drawn on top of it. The canvas paints its own
          background, which would otherwise cover them. */}
      <EdgeBars side="left" />
      <EdgeBars side="right" />
    </div>
  );
}
