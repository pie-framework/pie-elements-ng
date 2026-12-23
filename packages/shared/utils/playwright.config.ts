import { defineConfig, devices } from '@playwright/test';

// The specs serve the built module and DOMPurify through page.route, so no server runs and nothing
// is fetched from the network. Run `bun run build` first.
export default defineConfig({
  testDir: './tests/browser',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'line' : 'list',
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
