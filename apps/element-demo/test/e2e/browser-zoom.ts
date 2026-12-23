/**
 * Real browser zoom for e2e specs: Chromium's own tab zoom, in a temporary profile, with no
 * viewport emulation. Emulating a narrow viewport is not zoom: it changes the page's width but not
 * `devicePixelRatio`, and code that tells the two apart has to be tested against the real thing.
 *
 * Tab zoom is reachable only through the extensions API, so the helper loads a one-line extension
 * and drives `chrome.tabs.setZoom` from its service worker.
 * https://playwright.dev/docs/chrome-extensions
 * https://developer.chrome.com/docs/extensions/reference/api/tabs#method-setZoom
 */
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, expect, type Page, type TestInfo } from '@playwright/test';

type ZoomTabs = {
  query(query: { active: boolean; currentWindow: boolean }): Promise<Array<{ id: number }>>;
  setZoomSettings(id: number, settings: { mode: 'automatic'; scope: 'per-tab' }): Promise<void>;
  setZoom(id: number, factor: number): Promise<void>;
  getZoom(id: number): Promise<number>;
};

/** The browser window's width in screen pixels; the page is 1280 / zoom CSS pixels wide. */
export const WINDOW_WIDTH = 1280;

export type BrowserZoomOptions = {
  /** The screen's density, 1 by default; 2 is a 2x laptop screen, whose window is 2560 pixels. */
  screenScale?: number;
};

export async function withBrowserZoom(
  baseURL: string,
  testInfo: TestInfo,
  check: (
    page: Page,
    setZoom: (factor: number) => Promise<void>,
    capture: (name: string) => Promise<void>
  ) => Promise<void>,
  { screenScale = 1 }: BrowserZoomOptions = {}
) {
  const folder = await mkdtemp(join(tmpdir(), 'pie-browser-zoom-'));
  const extension = join(folder, 'extension');
  await mkdir(extension);
  await writeFile(
    join(extension, 'manifest.json'),
    JSON.stringify({
      manifest_version: 3,
      name: 'PIE zoom verification',
      version: '1.0',
      background: { service_worker: 'background.js' },
    })
  );
  await writeFile(
    join(extension, 'background.js'),
    'chrome.runtime.onInstalled.addListener(() => {});'
  );

  try {
    // The project's options reach this launch too: its headless shell cannot load extensions, and a
    // device scale factor would replace the screen density the zoom multiplies.
    const context = await chromium.launchPersistentContext(join(folder, 'profile'), {
      baseURL,
      channel: 'chromium',
      executablePath: undefined,
      headless: true,
      viewport: null,
      deviceScaleFactor: undefined,
      args: [
        `--window-size=${WINDOW_WIDTH},1024`,
        ...(screenScale === 1 ? [] : [`--force-device-scale-factor=${screenScale}`]),
        `--disable-extensions-except=${extension}`,
        `--load-extension=${extension}`,
      ],
    });

    try {
      const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
      const page = context.pages()[0] ?? (await context.newPage());

      // Playwright crops a screenshot of a zoomed page to its CSS size, so take the whole surface.
      const capture = async (name: string) => {
        const cdp = await context.newCDPSession(page);
        try {
          const { data } = await cdp.send('Page.captureScreenshot', {
            format: 'png',
            fromSurface: true,
            captureBeyondViewport: false,
          });
          await writeFile(testInfo.outputPath(name), Buffer.from(data, 'base64'));
        } finally {
          await cdp.detach();
        }
      };

      const setZoom = async (factor: number) => {
        const actual = await worker.evaluate(async (zoom) => {
          const tabs = (globalThis as unknown as { chrome: { tabs: ZoomTabs } }).chrome.tabs;
          const [tab] = await tabs.query({ active: true, currentWindow: true });
          await tabs.setZoomSettings(tab.id, { mode: 'automatic', scope: 'per-tab' });
          await tabs.setZoom(tab.id, zoom);
          return tabs.getZoom(tab.id);
        }, factor);

        expect(actual).toBeCloseTo(factor);
        await expect.poll(() => page.evaluate(() => innerWidth)).toBe(WINDOW_WIDTH / factor);
        await expect.poll(() => page.evaluate(() => devicePixelRatio)).toBe(factor * screenScale);
      };

      await check(page, setZoom, capture);
    } finally {
      await context.close();
    }
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
