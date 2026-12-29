import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@\/components\//, replacement: path("./components/") },
      { find: /^@\//, replacement: path("./app/") },
      // Next swaps this for an empty file on the server, which is where the tested code runs.
      { find: "server-only", replacement: path("./node_modules/next/dist/compiled/server-only/empty.js") },
    ],
  },
  test: { include: ["tests/**/*.test.ts"], setupFiles: ["tests/setup.ts"], hookTimeout: 30_000 },
});
