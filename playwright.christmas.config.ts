import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/christmas",
  testMatch: "christmas.spec.ts",
  use: { baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3271", timezoneId: "America/Cancun" },
  timeout: 60000,
  expect: { timeout: 10000 },
  workers: 1,
  reporter: "list",
});
