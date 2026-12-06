// Validation schemas for every file in /data. The backend validates at startup,
// and the frontends validate before use. Unknown keys (such as "$comment") are ignored.
import { z } from "zod";

const positiveInt = z.number().int().positive();
const nonNegativeInt = z.number().int().min(0);
const unitInterval = z.number().min(0).max(1);

export const gameConfigSchema = z.object({
  questions: z.object({
    defaultTimeLimitSeconds: z.number().int().min(5).max(120),
    revealSeconds: z.number().int().min(2).max(60),
    readySeconds: z.number().int().min(0).max(30),
    teamRevealSeconds: z.number().int().min(0).max(30),
    typeMsPerCharacter: z.number().int().min(0).max(500),
    basePoints: nonNegativeInt.max(10000),
    speedBonusCap: nonNegativeInt.max(10000),
  }),
  teamTiers: z
    .array(
      z.object({
        maxPlayers: positiveInt,
        teams: z.number().int().min(2).max(8),
      }),
    )
    .min(1)
    .refine(
      (tiers) =>
        tiers.every((tier, i) => i === 0 || tier.maxPlayers > (tiers[i - 1]?.maxPlayers ?? 0)),
      "teamTiers must be in ascending maxPlayers order",
    ),
  streaks: z.object({
    maxMultiplier: z.number().min(1).max(10),
    steps: z.array(
      z.object({
        correctInRow: positiveInt,
        multiplier: z.number().min(1).max(10),
      }),
    ),
  }),
  bonuses: z.object({
    checkpointIntervalRounds: positiveInt,
  }),
  rooms: z.object({
    maxPlayersPerRoom: z.number().int().min(2).max(200),
    roomCodeLength: z.literal(6),
    reconnectGraceSeconds: nonNegativeInt,
    lobbyNoHostMinutes: z.number().positive(),
    lobbyNoPlayersMinutes: z.number().positive(),
    emptyRoomCloseMinutes: z.number().positive(),
  }),
  limits: z.object({
    maxActiveRooms: positiveInt,
    maxSocketsTotal: positiveInt,
    maxRoomCreatesPerIpPerHour: positiveInt,
    wrongCodeAttemptsPerTenMinutes: positiveInt,
  }),
  retention: z.object({
    playerResultsDays: positiveInt,
  }),
});

export const teamsConfigSchema = z.object({
  teams: z
    .array(
      z.object({
        id: positiveInt,
        name: z.string().min(1).max(40),
        color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "color must be a hex colour like #e03131"),
        emblem: z.string().min(1).max(40),
      }),
    )
    .min(2)
    .max(8),
});

export const bonusesConfigSchema = z.object({
  bonuses: z
    .array(
      z.object({
        key: z.string().regex(/^[a-z][a-z-]*$/, "key must be lowercase words joined by hyphens"),
        title: z.string().min(1).max(60),
        type: z.enum(["checkpoint", "random"]),
        points: nonNegativeInt.max(10000).optional(),
        pointsPerCorrect: nonNegativeInt.max(1000).optional(),
        probability: unitInterval.optional(),
        confidenceWindowFraction: unitInterval.optional(),
      }),
    )
    .refine(
      (bonuses) => bonuses.every((b) => b.type !== "random" || b.probability !== undefined),
      "every random bonus needs a probability",
    )
    .refine(
      (bonuses) =>
        bonuses.every((b) => (b.points === undefined) !== (b.pointsPerCorrect === undefined)),
      "each bonus needs exactly one of points or pointsPerCorrect",
    ),
});

const effectLevelSchema = z
  .object({
    particlesPerBurst: nonNegativeInt,
    particleCap: nonNegativeInt,
    ambientLoops: z.boolean(),
  })
  .refine(
    (level) => level.particleCap >= level.particlesPerBurst,
    "particleCap must cover one burst",
  );

export const effectsConfigSchema = z.object({
  durationsMs: z.object({
    fast: positiveInt,
    base: positiveInt,
    slow: positiveInt,
  }),
  springs: z.record(
    z.string(),
    z.object({
      stiffness: positiveInt,
      damping: positiveInt,
    }),
  ),
  defaultLevel: z.object({
    player: z.enum(["high", "medium", "low", "reduced"]),
    projector: z.enum(["high", "medium", "low", "reduced"]),
  }),
  levels: z.object({
    high: effectLevelSchema,
    medium: effectLevelSchema,
    low: effectLevelSchema,
    reduced: effectLevelSchema,
  }),
});

export const brandingConfigSchema = z.object({
  title: z.string().min(1).max(60),
  appLabel: z.string().min(1).max(30),
  logoKey: z.string().min(1).max(40),
});

export const copyConfigSchema = z.object({
  app: z.object({ title: z.string().min(1).max(60) }),
  player: z.object({
    joinTitle: z.string().min(1),
    roomCodeLabel: z.string().min(1),
    nameLabel: z.string().min(1),
    waitingTitle: z.string().min(1),
    waitingBody: z.string().min(1),
    errors: z.record(z.string(), z.string().min(1)),
  }),
  projector: z.object({
    lobbyTitle: z.string().min(1),
    waitingForPlayers: z.string().min(1),
  }),
  editor: z.object({ signInTitle: z.string().min(1) }),
  game: z.object({
    answerLocked: z.string().min(1),
    secondsLeft: z.string().min(1),
    submit: z.string().min(1),
    correct: z.string().min(1),
    incorrect: z.string().min(1),
    noAnswer: z.string().min(1),
    points: z.string().min(1),
    streak: z.string().min(1),
    multiplier: z.string().min(1),
    teamTotal: z.string().min(1),
    teamAnswers: z.string().min(1),
    teamBonus: z.string().min(1),
    nextRound: z.string().min(1),
    endTitle: z.string().min(1),
    placing: z.string().min(1),
    yourTotal: z.string().min(1),
    bonusWon: z.string().min(1),
    numberLabel: z.string().min(1),
    startedNote: z.string().min(1),
  }),
  host: z.object({
    createTitle: z.string().min(1),
    roundsLabel: z.string().min(1),
    timeLabel: z.string().min(1),
    createSubmit: z.string().min(1),
    lobbyTitle: z.string().min(1),
    scanHint: z.string().min(1),
    startButton: z.string().min(1),
    removeButton: z.string().min(1),
    emptyLobby: z.string().min(1),
    createError: z.string().min(1),
    paused: z.string().min(1),
    correctAnswer: z.string().min(1),
    nextButton: z.string().min(1),
    pauseButton: z.string().min(1),
    resumeButton: z.string().min(1),
    endButton: z.string().min(1),
    endTitle: z.string().min(1),
    bonusLabel: z.string().min(1),
    chooseSet: z.string().min(1),
    startedNote: z.string().min(1),
  }),
});

export const blocklistSchema = z.array(z.string().min(1).max(40));

const questionBase = {
  id: z.string().regex(/^[a-z0-9-]{1,40}$/, "id must be lowercase letters, digits, or hyphens"),
  text: z.string().min(1).max(280),
  timeLimitSeconds: z.number().int().min(5).max(120).optional(),
  basePoints: z.number().int().min(0).max(10000).optional(),
};

const questionSchema = z.discriminatedUnion("type", [
  z.strictObject({
    ...questionBase,
    type: z.literal("true_false"),
    correctAnswer: z.enum(["True", "False"]),
  }),
  z
    .strictObject({
      ...questionBase,
      type: z.literal("multiple_choice"),
      options: z.array(z.string().min(1).max(100)).min(2).max(4),
      correctAnswer: z.string().min(1).max(100),
    })
    .refine((question) => new Set(question.options).size === question.options.length, {
      message: "options must be unique",
    })
    .refine((question) => question.options.includes(question.correctAnswer), {
      message: "correctAnswer must be one of the options",
    }),
  z.strictObject({
    ...questionBase,
    type: z.literal("numeric"),
    correctAnswer: z.number(),
    tolerance: z.number().min(0).default(0),
  }),
]);

export const questionSetSchema = z
  .object({
    title: z.string().min(1).max(80),
    questions: z.array(questionSchema).min(1).max(50),
  })
  .refine(
    (set) => new Set(set.questions.map((question) => question.id)).size === set.questions.length,
    {
      message: "question ids must be unique within a set",
    },
  );

export type QuestionSet = z.infer<typeof questionSetSchema>;

export type GameConfig = z.infer<typeof gameConfigSchema>;
export type TeamsConfig = z.infer<typeof teamsConfigSchema>;
export type BonusesConfig = z.infer<typeof bonusesConfigSchema>;
export type EffectsConfig = z.infer<typeof effectsConfigSchema>;
export type BrandingConfig = z.infer<typeof brandingConfigSchema>;
export type CopyConfig = z.infer<typeof copyConfigSchema>;
