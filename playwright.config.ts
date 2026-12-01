import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests run the dev server against the local fixture API
 * (tests/fixture-server.mjs). Nothing is sent to MindTech: the app's API origin points at
 * the fixture server and every request to *.mindtech.kz is blocked in tests/e2e/test.ts.
 *
 * Uses the installed Google Chrome (no browser download). Set PW_BROWSER=chromium to use
 * Playwright's own Chromium instead (after `npx playwright install chromium`).
 */
const PORT = 5190;
const FIXTURE_API = "http://127.0.0.1:18300";
const browser = process.env.PW_BROWSER === "chromium" ? {} : { channel: "chrome" };

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  // The fixture server keeps orders in memory; one worker keeps tests independent of order.
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  timeout: 30_000,
  expect: { timeout: 7_000, toHaveScreenshot: { maxDiffPixelRatio: 0.002 } },
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    locale: "ru-RU",
    timezoneId: "Asia/Almaty",
    trace: "retain-on-failure",
    ...browser,
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 850 }, ...browser },
      grepInvert: /@mobile|@visual/,
    },
    { name: "mobile", use: { ...devices["Pixel 7"], ...browser }, grep: /@mobile/ },
    {
      name: "visual",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 850 }, ...browser },
      grep: /@visual/,
    },
  ],
  webServer: [
    {
      command: "node tests/fixture-server.mjs",
      url: `${FIXTURE_API}/api/guest/public/`,
      reuseExistingServer: false,
    },
    {
      // --bypass-lock: Vite 8.4 refuses a second dev server per project; a local one may be running.
      command: `npx vite --port ${PORT} --strictPort --host 127.0.0.1 --bypass-lock`,
      url: `http://127.0.0.1:${PORT}`,
      env: { VITE_API_ORIGIN: FIXTURE_API },
      reuseExistingServer: false,
    },
  ],
});
