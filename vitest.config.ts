import path from "node:path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts", "test/**/*.test.js"],
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "lcov"],
      exclude: [
        "**/*.test.*",
        "**/*.d.ts",
        "**/node_modules/**",
        "**/dist/**",
        "**/peer/**",
        "**/esnext/**",
        "**/standalone/**",
      ],
      include: ["src/**/*"],
    },
    restoreMocks: true,
    snapshotFormat: {
      printBasicPrototype: true,
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "@test": path.resolve(import.meta.dirname, "test"),
    },
  },
});
