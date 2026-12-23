/* Browser checks for the game page. Run with "npm run e2e".
   The first time on a new machine: npx playwright install chromium firefox webkit */
import { defineConfig } from '@playwright/test';

const PORT = 4321;
// Set this to use a Chromium that is already on the machine instead of Playwright's own.
const executablePath = process.env.CHROMIUM_PATH;

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    launchOptions: executablePath ? { executablePath } : {},
  },
  projects: [
    { name: 'laptop', use: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } },
    { name: 'retina', use: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 } },
    // The other engines, at the laptop's size: "npm run e2e:browsers".
    {
      name: 'firefox',
      use: {
        browserName: 'firefox',
        viewport: { width: 1440, height: 900 },
        // So that a machine without a graphics card still draws as a laptop would.
        launchOptions: { firefoxUserPrefs: { 'webgl.force-enabled': true } },
      },
    },
    {
      name: 'webkit',
      use: { browserName: 'webkit', viewport: { width: 1440, height: 900 }, launchOptions: {} },
    },
  ],
  webServer: {
    // --ignore-lock keeps the preview server in the foreground, so Playwright can stop it.
    command: `npm run build && npm run preview -- --port ${PORT} --ignore-lock`,
    url: `http://localhost:${PORT}/game/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
