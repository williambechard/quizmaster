// Builds the Express app. No ports are opened here, so tests can import it directly.
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import type { AppConfig } from "./config/loadConfig";
import type { Env } from "./config/env";
import { isAllowedOrigin } from "./transport/http/middleware/cors";
import { createHealthRouter } from "./transport/http/routes/health";

export function createApp(env: Env, config: AppConfig): Express {
  const app = express();

  app.disable("x-powered-by");
  // Render sits behind one proxy hop. Trust only that hop so client IPs cannot be spoofed.
  app.set("trust proxy", 1);
  app.locals.config = config;

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        callback(null, isAllowedOrigin(origin, env));
      },
    }),
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(createHealthRouter());

  return app;
}
