// Builds the Express app. No ports are opened here, so tests can import it directly.
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import type { AppConfig } from "./config/loadConfig";
import type { Env } from "./config/env";
import type { RoomService } from "./services/rooms/roomService";
import type { QuestionSetSource } from "./data/questionSetCache";
import { isAllowedOrigin } from "./transport/http/middleware/cors";
import { createHealthRouter } from "./transport/http/routes/health";
import { createRoomsRouter } from "./transport/http/routes/rooms";
import { createQuestionSetsRouter } from "./transport/http/routes/questionSets";

export function createApp(
  env: Env,
  config: AppConfig,
  roomService: RoomService,
  questionSets: QuestionSetSource,
): Express {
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
  app.use(createRoomsRouter(roomService));
  app.use(createQuestionSetsRouter(questionSets));

  return app;
}
