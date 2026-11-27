import { defineConfig } from "vitest/config";

// The archived desktop app (archive/) is not part of the build or the test run.
export default defineConfig({
  test: { exclude: ["**/node_modules/**", "archive/**", "widget/**", "dist/**"] },
});
