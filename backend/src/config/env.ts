// Environment configuration. Required variables are checked at startup.
// Error messages name the variable but never echo its value (design/17_security.md).
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(8080),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  CORS_ORIGINS: z.string().min(1),
  SUPABASE_URL: z.url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  JOIN_LOG_HASH_KEY: z.string().min(32, "JOIN_LOG_HASH_KEY must be at least 32 characters"),
  ROOM_CREATION_ENABLED: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true"),
});

export interface Env {
  PORT: number;
  NODE_ENV: "development" | "test" | "production";
  corsOrigins: string[];
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  JOIN_LOG_HASH_KEY: string;
  ROOM_CREATION_ENABLED: boolean;
}

export function loadEnv(source: Record<string, string | undefined>): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const problems = parsed.error.issues
      .map((issue) => `  ${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${problems}`);
  }

  const { CORS_ORIGINS, ...rest } = parsed.data;
  return {
    ...rest,
    corsOrigins: CORS_ORIGINS.split(",")
      .map((origin) => origin.trim())
      .filter((origin) => origin.length > 0),
  };
}
