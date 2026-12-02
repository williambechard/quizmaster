// Motion presets read from data/effects.config.json so timings live in one place.
import effects from "@quiz/data/effects.config.json";

export const motionDurationsMs = effects.durationsMs;
export const springPresets = effects.springs;
