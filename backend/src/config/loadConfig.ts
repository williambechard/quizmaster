// Loads and validates every file in /data at startup. A bad file stops the server
// with the file name and the failing fields (design/05_data_model.md).
import {
  blocklistSchema,
  bonusesConfigSchema,
  brandingConfigSchema,
  copyConfigSchema,
  effectsConfigSchema,
  gameConfigSchema,
  questionSetSchema,
  teamsConfigSchema,
  type BonusesConfig,
  type BrandingConfig,
  type CopyConfig,
  type EffectsConfig,
  type GameConfig,
  type QuestionSet,
  type TeamsConfig,
} from "@quiz/shared";
import type { ZodType } from "zod";
import blocklistJson from "@quiz/data/blocklist.json" with { type: "json" };
import bonusesJson from "@quiz/data/bonuses.config.json" with { type: "json" };
import brandingJson from "@quiz/data/branding.config.json" with { type: "json" };
import copyJson from "@quiz/data/copy.config.json" with { type: "json" };
import effectsJson from "@quiz/data/effects.config.json" with { type: "json" };
import gameJson from "@quiz/data/game.config.json" with { type: "json" };
import sampleSetJson from "@quiz/data/sample-question-set.json" with { type: "json" };
import teamsJson from "@quiz/data/teams.config.json" with { type: "json" };

export interface AppConfig {
  game: GameConfig;
  teams: TeamsConfig;
  bonuses: BonusesConfig;
  effects: EffectsConfig;
  branding: BrandingConfig;
  copy: CopyConfig;
  blocklist: string[];
  /** Question sets by ID. Until the content platform exists, only the sample set is loaded. */
  questionSets: Record<string, QuestionSet>;
}

function parseFile<T>(fileName: string, schema: ZodType<T>, raw: unknown): T {
  const result = schema.safeParse(raw);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  ${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid data/${fileName}:\n${problems}`);
  }
  return result.data;
}

export function loadConfig(): AppConfig {
  return {
    game: parseFile("game.config.json", gameConfigSchema, gameJson),
    teams: parseFile("teams.config.json", teamsConfigSchema, teamsJson),
    bonuses: parseFile("bonuses.config.json", bonusesConfigSchema, bonusesJson),
    effects: parseFile("effects.config.json", effectsConfigSchema, effectsJson),
    branding: parseFile("branding.config.json", brandingConfigSchema, brandingJson),
    copy: parseFile("copy.config.json", copyConfigSchema, copyJson),
    blocklist: parseFile("blocklist.json", blocklistSchema, blocklistJson),
    questionSets: {
      "sample-question-set": parseFile(
        "sample-question-set.json",
        questionSetSchema,
        sampleSetJson,
      ),
    },
  };
}
