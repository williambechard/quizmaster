/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const src = (folder: string): string => fileURLToPath(new URL(`./src/${folder}`, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@app": src("app"),
      "@screens": src("screens"),
      "@components": src("components"),
      "@hooks": src("hooks"),
      "@services": src("services"),
      "@config": src("config"),
      "@lib": src("lib"),
    },
  },
  server: {
    // Packages are symlinked from the monorepo root, so Vite must be allowed to serve them.
    fs: { allow: [repoRoot] },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
  },
});
