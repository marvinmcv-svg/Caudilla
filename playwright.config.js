// End-to-end suite: two desktop sizes, a tablet and three phones (all on Chromium, with each device's viewport, touch and user agent).
const { defineConfig, devices } = require("@playwright/test");
const BASE = process.env.E2E_BASE_URL || "http://localhost:4173";

module.exports = defineConfig({
  testDir: "tests/e2e",
  timeout: 45_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: { baseURL: BASE, trace: "off", screenshot: "only-on-failure", locale: "es-BO", timezoneId: "America/La_Paz" },
  projects: [
    { name: "desktop-1440", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "laptop-1280", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } } },
    { name: "tablet-ipad", use: { ...devices["iPad (gen 7)"], browserName: "chromium" } },
    { name: "iphone-14", use: { ...devices["iPhone 14"], browserName: "chromium" } },
    { name: "iphone-se", use: { ...devices["iPhone SE"], browserName: "chromium" } },
    { name: "pixel-7", use: { ...devices["Pixel 7"] } },
  ],
  webServer: process.env.E2E_BASE_URL ? undefined : { command: "node tests/e2e/server.js", url: BASE, reuseExistingServer: true, env: { ANTHROPIC_API_KEY: "" } },
});
