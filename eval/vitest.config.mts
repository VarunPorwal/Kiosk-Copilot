import { defineConfig } from "vitest/config";

// Separate config so `npm run eval` never runs with the unit tests (and vice versa).
export default defineConfig({
  test: { include: ["eval/**/*.eval.ts"], reporters: ["default"] },
});
