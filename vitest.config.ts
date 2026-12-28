import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    exclude: ["tmp_zip/**", "dist/**", "node_modules/**"],
  },
});
