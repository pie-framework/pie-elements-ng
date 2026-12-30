import { defineConfig, devices, type Project } from '@playwright/test';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import type { A11yScanProject } from './src/lib/a11y/scan-projects';

function resolveLocalBrowsersDir(): string | undefined {
  const systemCache = join(homedir(), 'Library', 'Caches', 'ms-playwright');
  if (existsSync(systemCache)) {
    return systemCache;
  }

  const bunModulesDir = join(process.cwd(), 'node_modules', '.bun');
  if (!existsSync(bunModulesDir)) {
    return undefined;
  }

  const entries = readdirSync(bunModulesDir).filter((entry) =>
    entry.startsWith('playwright-core@')
  );

  for (const entry of entries) {
    const candidate = join(
      bunModulesDir,
      entry,
      'node_modules',
      'playwright-core',
      '.local-browsers'
    );
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  return undefined;
}

function resolveLocalChromium(): string | undefined {
  const localBrowsersDir = resolveLocalBrowsersDir();
  if (!localBrowsersDir || !existsSync(localBrowsersDir)) {
    return undefined;
  }

  const entries = readdirSync(localBrowsersDir).filter((entry) =>
    entry.startsWith('chromium_headless_shell-')
  );

  for (const entry of entries) {
    const arm64Path = join(
      localBrowsersDir,
      entry,
      'chrome-headless-shell-mac-arm64',
      'chrome-headless-shell'
    );
    if (existsSync(arm64Path)) {
      return arm64Path;
    }

    const x64Path = join(
      localBrowsersDir,
      entry,
      'chrome-headless-shell-mac-x64',
      'chrome-headless-shell'
    );
    if (existsSync(x64Path)) {
      return x64Path;
    }
  }

  return undefined;
}

const localChromium = resolveLocalChromium();
const useExternalServer = process.env.PIE_A11Y_EXTERNAL_SERVER === '1';
const suiteName = process.env.A11Y_SUITE === 'inventory' ? 'inventory' : 'scenarios';
const htmlReportDir =
  process.env.A11Y_PLAYWRIGHT_REPORT_DIR || `playwright-a11y-report/${suiteName}`;
const baseURL = 'http://localhost:5223';

type ScanProject = Project & { name: A11yScanProject };

const defaultProject: ScanProject = {
  name: 'chromium',
  use: { ...devices['Desktop Chrome'] },
};

/**
 * The demo app follows the colour scheme, which would put PIE's dark theme on the dark system
 * palette. Hosts keep the light theme there, and only its dark inks vanish on that palette, so
 * both forced-colours projects pin it.
 */
const lightTheme = {
  cookies: [],
  origins: [{ origin: baseURL, localStorage: [{ name: 'theme', value: 'light' }] }],
};

/**
 * Chromium only: its emulated system palette follows `colorScheme`, where Firefox emulates a
 * light palette and WebKit forces no colours.
 */
const mediaProjects: ScanProject[] = [
  {
    name: 'reduced-motion',
    use: { ...devices['Desktop Chrome'], reducedMotion: 'reduce' },
  },
  {
    name: 'forced-colors-light',
    use: {
      ...devices['Desktop Chrome'],
      forcedColors: 'active',
      colorScheme: 'light',
      storageState: lightTheme,
    },
  },
  {
    name: 'forced-colors-dark',
    use: {
      ...devices['Desktop Chrome'],
      forcedColors: 'active',
      colorScheme: 'dark',
      storageState: lightTheme,
    },
  },
];

export default defineConfig({
  testDir: './test/a11y',
  testMatch: ['**/*.spec.ts'],
  // Playwright empties this directory when a run starts, so it cannot hold the reports: a second
  // run, such as CI's inventory sweep, would delete the first one's.
  outputDir: './test-results/playwright',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [['html', { outputFolder: htmlReportDir }], ['list']],
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
    ...(localChromium ? { launchOptions: { executablePath: localChromium } } : {}),
  },
  // The inventory is a baseline of the default media settings.
  projects: suiteName === 'inventory' ? [defaultProject] : [defaultProject, ...mediaProjects],
  webServer: useExternalServer
    ? undefined
    : {
        command: 'bun run dev',
        url: baseURL,
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
