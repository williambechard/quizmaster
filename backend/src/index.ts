// Entry point. Validates configuration, starts HTTP and Socket.IO, and shuts down cleanly.
import { loadEnv } from "./config/env";
import { loadConfig } from "./config/loadConfig";
import { buildServer } from "./server";

function main(): void {
  const env = loadEnv(process.env);
  const config = loadConfig();
  const server = buildServer(env, config);

  server.httpServer.listen(env.PORT, () => {
    console.log(`Quizmaster backend listening on port ${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = (signal: NodeJS.Signals): void => {
    console.log(`${signal} received, closing server`);
    server.realtime.dispose();
    void server.realtime.io.close();
    server.httpServer.close(() => {
      process.exit(0);
    });
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

main();
