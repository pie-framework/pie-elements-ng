/**
 * PIE-1866: the rich-text editors' toolbars grow with browser zoom up to 200% and hold that size
 * past it, so at 400% zoom the toolbar does not take the room the text needs.
 *
 * The zoom is Chromium's own tab zoom (see browser-zoom.ts). A button's on-screen size is its CSS
 * size times the zoom, on the 1x screen the helper's window has.
 */
import { expect, type FrameLocator, type Locator, type Page, test } from '@playwright/test';
import { withBrowserZoom } from './browser-zoom';
import { getModelFromSource, switchTab, updateModelInSource } from './test-helpers';

type Scope = Page | FrameLocator;

type Surface = {
  name: string;
  route: string;
  /** Loads the surface, already at `route`, with its toolbar enabled. */
  prepare?: (page: Page) => Promise<void>;
  text: (scope: Scope) => Locator;
  /** The editor's toolbar while it is open. */
  toolbar: string;
  button: string;
};

const ete: Surface = {
  name: 'extended-text-entry response',
  route: '/extended-text-entry/deliver?mode=gather&role=student',
  text: (scope) => scope.locator('[contenteditable="true"]').first(),
  toolbar: '.pie-toolbar.focused',
  button: 'button.toolbarButton',
};

const ecr: Surface = {
  name: 'explicit-constructed-response blank',
  route: '/explicit-constructed-response/source',
  // The demo turns the blanks' character toolbar off; a student sees it when the item has it on.
  prepare: async (page) => {
    await page.locator('[data-testid="source-editor"]').waitFor({ timeout: 60_000 });
    const model = await getModelFromSource(page);
    await updateModelInSource(page, {
      ...model,
      responseAreaInputConfiguration: { characters: { disabled: false } },
    });
    await switchTab(page, 'deliver');
  },
  text: (scope) => scope.locator('[contenteditable="true"]').first(),
  toolbar: '.pie-toolbar.focused',
  button: 'button.toolbarButton',
};

const svelteAuthor: Surface = {
  name: 'simple-cloze authoring field (Svelte editor)',
  route: '/simple-cloze/author',
  text: (scope) => scope.locator('.pie-editable-html [contenteditable="true"]').first(),
  toolbar: '.pie-editable-html .toolbar.focused',
  button: 'button.pie-toolbar-btn',
};

type Box = { left: number; right: number; width: number; height: number };
type Measure = { innerWidth: number; bar: Box; first: Box; last: Box };

const measure = (toolbar: Locator, button: string): Promise<Measure> =>
  toolbar.evaluate((bar, selector) => {
    const box = (el: Element) => {
      const { left, right, width, height } = el.getBoundingClientRect();
      return { left, right, width, height };
    };
    const buttons = [...bar.querySelectorAll(selector)].filter(
      (el) => el.getClientRects().length > 0
    );
    return {
      innerWidth,
      bar: box(bar),
      first: box(buttons[0]),
      last: box(buttons[buttons.length - 1]),
    };
  }, button);

async function openToolbar(scope: Scope, surface: Surface) {
  const text = surface.text(scope);
  await text.waitFor();
  await text.focus();
  const toolbar = scope.locator(surface.toolbar).first();
  await expect(toolbar).toBeVisible();
  return toolbar;
}

const buttonWidth = async (toolbar: Locator, surface: Surface) =>
  (await measure(toolbar, surface.button)).first.width;

test.describe('editor toolbar under browser zoom', () => {
  for (const surface of [ete, ecr, svelteAuthor]) {
    test(`${surface.name}: grows to 200% zoom and holds that size at 400%`, async ({
      baseURL,
    }, testInfo) => {
      test.skip(testInfo.project.name !== 'chromium', 'tab zoom is a Chromium extension API');

      await withBrowserZoom(baseURL as string, testInfo, async (page, setZoom, capture) => {
        await page.goto(surface.route);
        await surface.prepare?.(page);
        const toolbar = await openToolbar(page, surface);
        const at100 = await measure(toolbar, surface.button);

        await setZoom(2);
        await expect.poll(() => buttonWidth(toolbar, surface)).toBeCloseTo(at100.first.width, 1);
        await toolbar.scrollIntoViewIfNeeded();
        await capture('200.png');

        await setZoom(4);
        // The CSS size halves, so the on-screen size, CSS size times zoom, is the 200% one.
        await expect
          .poll(() => buttonWidth(toolbar, surface))
          .toBeCloseTo(at100.first.width / 2, 1);
        await toolbar.scrollIntoViewIfNeeded();
        await capture('400.png');

        const at400 = await measure(toolbar, surface.button);
        expect(at400.first.height).toBeCloseTo(at100.first.height / 2, 1);
        // Its fill still covers every button, and the toolbar fits the 320px page.
        expect(at400.bar.left).toBeLessThanOrEqual(at400.first.left + 0.5);
        expect(at400.bar.right).toBeGreaterThanOrEqual(at400.last.right - 0.5);
        expect(at400.bar.left).toBeGreaterThanOrEqual(-0.5);
        expect(at400.bar.right).toBeLessThanOrEqual(at400.innerWidth + 0.5);

        await setZoom(1);
        await expect.poll(() => buttonWidth(toolbar, surface)).toBeCloseTo(at100.first.width, 1);
      });
    });
  }

  // A page narrower than the window is not zoom. Estimating zoom from the width ratio alone once
  // shrank controls in narrow frames to a few pixels.
  for (const surface of [ete, svelteAuthor]) {
    test(`${surface.name}: keeps its full size in a 320px frame at 100%`, async ({
      page,
    }, testInfo) => {
      // A frame's width ratio is confirmed to read as zoom in Chromium only.
      test.skip(testInfo.project.name !== 'chromium', 'the precondition is checked in Chromium');
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(surface.route);
      const wide = await buttonWidth(await openToolbar(page, surface), surface);

      await page.setContent(
        `<iframe src="${page.url()}" style="width: 320px; height: 880px; border: 0"></iframe>`
      );
      const frame = page.frameLocator('iframe');
      const toolbar = await openToolbar(frame, surface);

      // The frame reads as 400% from its width ratio, which is what makes this case.
      expect(await frame.locator('body').evaluate(() => outerWidth / innerWidth)).toBeGreaterThan(
        2
      );
      await expect(toolbar).not.toHaveAttribute('style', /zoom/);
      expect(await buttonWidth(toolbar, surface)).toBeCloseTo(wide, 1);
    });
  }
});
