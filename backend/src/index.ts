// Entry point. Validates configuration, starts HTTP and Socket.IO, and shuts down cleanly.
import { createServer } from "node:http";
import { createApp } from "./app";
import { loadEnv } from "./config/env";
import { loadConfig } from "./config/loadConfig";
import { createSocketServer } from "./transport/socket/createSocketServer";

function main(): void {
  const env = loadEnv(process.env);
  const config = loadConfig();

  const httpServer = createServer(createApp(env, config));
  const io = createSocketServer(httpServer, env);

  httpServer.listen(env.PORT, () => {
    console.log(`Quizmaster backend listening on port ${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = (signal: NodeJS.Signals): void => {
    console.log(`${signal} received, closing server`);
    void io.close();
    httpServer.close(() => {
      process.exit(0);
    });
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

main();
