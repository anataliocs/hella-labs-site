// E2E smoke tests (`pnpm test:e2e`). They run against `astro preview`, which serves the built
// dist/ folder, so run `pnpm build` first (`pnpm validate` does). The /api/* Worker isn't part of
// the preview server, so tests stay on static pages.
import { defineConfig, devices } from "@playwright/test";

// Not 4321, so a running `pnpm dev` server is never mistaken for the preview server
const PORT = 4322;
const isCI = !!process.env.CI;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `pnpm preview --port ${PORT}`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !isCI,
    timeout: 30_000,
  },
});
