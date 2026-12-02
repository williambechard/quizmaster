// Entry point. Validates configuration, loads question sets from Supabase, starts HTTP and
// Socket.IO, and shuts down cleanly.
import { loadEnv } from "./config/env";
import { loadConfig } from "./config/loadConfig";
import { createQuestionSetCache } from "./data/questionSetCache";
import { createServiceClient, createSupabasePersistence } from "./data/supabasePersistence";
import { createWriteQueue } from "./services/persistence/writeQueue";
import { buildServer } from "./server";

const QUESTION_SET_REFRESH_MS = 60_000;
const QUEUE_RETRY_MS = 30_000;
const QUEUE_MAX_SIZE = 1000;

const log = (message: string): void => {
  console.warn(`[quizmaster] ${message}`);
};

async function main(): Promise<void> {
  const env = loadEnv(process.env);
  const config = loadConfig();

  const database = createSupabasePersistence(
    createServiceClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY),
  );
  const questionSets = createQuestionSetCache({
    load: () =>
      database.loadQuestionSets((slug, reason) =>
        log(`Skipped invalid question set ${slug}: ${reason}`),
      ),
    fallback: config.questionSets,
    log,
  });
  await questionSets.refresh();
  log(`Question sets loaded from ${questionSets.origin()}.`);

  const queue = createWriteQueue({ maxSize: QUEUE_MAX_SIZE, log });
  const server = buildServer(env, config, { persistence: database, questionSets, queue, log });

  const refreshTimer = setInterval(() => {
    void questionSets.refresh();
  }, QUESTION_SET_REFRESH_MS);
  const retryTimer = setInterval(() => {
    void queue.flush();
  }, QUEUE_RETRY_MS);
  refreshTimer.unref();
  retryTimer.unref();

  server.httpServer.listen(env.PORT, () => {
    console.log(`Quizmaster backend listening on port ${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = (signal: NodeJS.Signals): void => {
    console.log(`${signal} received, closing server`);
    clearInterval(refreshTimer);
    clearInterval(retryTimer);
    server.realtime.dispose();
    void server.realtime.io.close();
    server.httpServer.close(() => {
      process.exit(0);
    });
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

main().catch((error: unknown) => {
  const reason = error instanceof Error ? error.message : String(error);
  console.error(`Backend failed to start: ${reason}`);
  process.exit(1);
});
