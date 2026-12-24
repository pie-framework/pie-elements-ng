/**
 * PIE-1867: the rich-text editors' toolbar tooltips grow with browser zoom up to 200% and hold that
 * size past it, as the toolbars do (PIE-1866). A `title` tooltip is drawn by the browser at one size
 * whatever the zoom, so the editors draw their own.
 *
 * The zoom is Chromium's own tab zoom (see browser-zoom.ts). A tooltip's on-screen size is its CSS
 * size times the zoom, on the 1x screen the helper's window has.
 */
import { expect, type Locator, type Page, test } from '@playwright/test';
import { withBrowserZoom } from './browser-zoom';
import { getModelFromSource, switchTab, updateModelInSource } from './test-helpers';

type Surface = {
  name: string;
  route: string;
  /** Loads the surface, already at `route`, with its toolbar enabled. */
  prepare?: (page: Page) => Promise<void>;
  text: (page: Page) => Locator;
  /** The editor's toolbar while it is open. */
  toolbar: string;
};

const surfaces: Surface[] = [
  {
    name: 'extended-text-entry response',
    route: '/extended-text-entry/deliver?mode=gather&role=student',
    text: (page) => page.locator('[contenteditable="true"]').first(),
    toolbar: '.pie-toolbar.focused',
  },
  {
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
    text: (page) => page.locator('[contenteditable="true"]').first(),
    toolbar: '.pie-toolbar.focused',
  },
  {
    name: 'simple-cloze authoring field (Svelte editor)',
    route: '/simple-cloze/author',
    text: (page) => page.locator('.pie-editable-html [contenteditable="true"]').first(),
    toolbar: '.pie-editable-html .toolbar.focused',
  },
];

/** A toolbar's alignment menu, its options and the buttons beside it, by their tooltips. */
const alignmentMenus = [
  {
    name: 'simple-cloze authoring field (Svelte editor)',
    route: '/simple-cloze/author',
    text: (page: Page) => page.locator('.pie-editable-html [contenteditable="true"]').first(),
    toolbar: '.pie-editable-html .toolbar.focused',
    trigger: 'Text Alignment',
    left: 'Align Left',
    center: 'Align Center',
    right: 'Align Right',
    neighbours: ['Insert Image', 'Bullet List', 'Numbered List', 'Undo'],
  },
  {
    name: 'passage authoring field (React editor)',
    route: '/passage/author',
    text: (page: Page) => page.locator('[contenteditable="true"]').nth(1),
    toolbar: '.pie-toolbar.focused',
    trigger: 'Text alignment',
    left: 'Align to start',
    center: 'Center',
    right: 'Align to end',
    neighbours: ['Spanish characters (ñ)', 'Special characters (€)', 'Undo', 'Redo'],
  },
];

type Box = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
};
type Shown = {
  text: string;
  name: string;
  inTopLayer: boolean;
  tip: Box;
  button: Box;
  innerWidth: number;
  innerHeight: number;
};

/** Moves the mouse onto the toolbar's first button with a tooltip and reads the tooltip it opens. */
async function hoverAndRead(page: Page, toolbar: Locator): Promise<Shown> {
  await page.mouse.move(0, 0);
  await expect(page.locator('[data-pie-tooltip]')).toHaveCount(0);
  const button = toolbar.locator('[data-tooltip]').first();
  await button.hover();

  const tip = page.locator('[data-pie-tooltip]');
  await expect(tip).toBeVisible();
  return button.evaluate((el) => {
    const shown = document.querySelector('[data-pie-tooltip]') as HTMLElement;
    const read = (node: Element) => {
      const { left, top, right, bottom, width, height } = node.getBoundingClientRect();
      return { left, top, right, bottom, width, height };
    };
    return {
      text: shown.textContent ?? '',
      name: el.getAttribute('aria-label') ?? '',
      inTopLayer: shown.matches(':popover-open'),
      tip: read(shown),
      button: read(el),
      innerWidth,
      innerHeight,
    };
  });
}

/**
 * Turns on extended-text-entry's special characters, from its Source tab, and opens their picker
 * in delivery. Returns the picker's € key.
 */
async function openSpecialCharacters(page: Page): Promise<Locator> {
  await page.locator('[data-testid="source-editor"]').waitFor({ timeout: 60_000 });
  const model = await getModelFromSource(page);
  await updateModelInSource(page, { ...model, spanishInput: true, specialInput: true });
  await switchTab(page, 'deliver');
  const text = page.locator('[contenteditable="true"]').first();
  await text.waitFor();
  await text.focus();
  const toolbar = page.locator('.pie-toolbar.focused').first();
  await expect(toolbar).toBeVisible();
  await toolbar.locator('button', { hasText: '€' }).click();
  const key = page.locator('.insert-character-dialog button', { hasText: '€' }).first();
  await expect(key).toBeVisible();
  return key;
}

/** Moves the mouse onto the picker's key and returns the preview it opens. */
async function hoverPreview(page: Page, key: Locator): Promise<Locator> {
  await page.mouse.move(0, 0);
  await expect(page.locator('#mouse-over-popover')).toHaveCount(0);
  await key.hover();
  const preview = page.locator('#mouse-over-popover > div');
  await expect(preview).toContainText('€');
  return preview;
}

// In every engine the suite runs, the Firefox and WebKit ones included under PIE_E2E_CROSS_BROWSER=1.
test.describe('editor toolbar tooltips', () => {
  for (const surface of surfaces) {
    test(`${surface.name}: names the button under the mouse beside it, until Escape`, async ({
      page,
    }) => {
      await page.goto(surface.route);
      await surface.prepare?.(page);
      const text = surface.text(page);
      await text.waitFor();
      await text.focus();
      const toolbar = page.locator(surface.toolbar).first();
      await expect(toolbar).toBeVisible();
      await expect(toolbar.locator('[title]')).toHaveCount(0);

      const shown = await hoverAndRead(page, toolbar);
      expect(shown.text).toBe(shown.name);
      expect(shown.inTopLayer).toBe(true);
      const { tip, button } = shown;
      expect(tip.top >= button.bottom - 0.5 || tip.bottom <= button.top + 0.5).toBe(true);
      expect(tip.left + tip.width / 2).toBeCloseTo(
        Math.max(tip.width / 2 + 4, button.left + button.width / 2),
        0
      );

      await page.keyboard.press('Escape');
      await expect(page.locator('[data-pie-tooltip]')).toHaveCount(0);
      await expect(text).toBeFocused();
    });
  }

  for (const menu of alignmentMenus) {
    test(`${menu.name}: no tooltip covers the open alignment menu, so one click aligns`, async ({
      page,
    }) => {
      await page.goto(menu.route);
      const text = menu.text(page);
      await text.waitFor({ timeout: 60_000 });
      await text.focus();
      const toolbar = page.locator(menu.toolbar).first();
      await expect(toolbar).toBeVisible();
      const button = (name: string) => toolbar.locator(`[data-tooltip="${name}"]`);
      const tip = page.locator('[data-pie-tooltip]');
      const alignment = () =>
        text
          .locator(':scope > *')
          .first()
          .evaluate((block) => getComputedStyle(block).textAlign);

      await button(menu.trigger).click();
      await button(menu.right).click();
      await expect.poll(alignment).toMatch(/^(right|end)$/);

      await button(menu.trigger).click();
      await button(menu.center).hover();
      await expect(tip).toHaveText(menu.center);
      for (const name of [menu.trigger, ...menu.neighbours]) {
        await button(name).hover();
        await page.waitForTimeout(600);
        await expect(tip).toHaveCount(0);
      }

      await button(menu.left).click({ timeout: 5_000 });
      await expect.poll(alignment).toMatch(/^(left|start)$/);
      await expect(button(menu.left)).toBeHidden();
    });
  }

  // The picker opens below the toolbar, outside it, where the tooltips of the buttons above it open.
  test('passage authoring title (React editor): no tooltip covers the open character picker, so one click inserts', async ({
    page,
  }) => {
    await page.goto('/passage/author');
    const text = page.locator('[contenteditable="true"]').first();
    await text.waitFor({ timeout: 60_000 });
    await text.focus();
    const toolbar = page.locator('.pie-toolbar.focused').first();
    await expect(toolbar).toBeVisible();
    const button = (name: string) => toolbar.locator(`[data-tooltip="${name}"]`);
    const tip = page.locator('[data-pie-tooltip]');

    const opener = button('Special characters (€)');
    await opener.click();
    await expect(opener).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.insert-character-dialog button').first()).toBeVisible();
    for (const name of ['Spanish characters (ñ)', 'Undo', 'Special characters (€)']) {
      await button(name).hover();
      await page.waitForTimeout(600);
      await expect(tip).toHaveCount(0);
    }

    // From the button straight down onto the top edge of the key below it, where its tooltip opened.
    const below = await opener.evaluate((el) => {
      const from = el.getBoundingClientRect();
      const x = from.left + from.width / 2;
      const keys = [...document.querySelectorAll('.insert-character-dialog button')];
      const key = keys.find(
        (k) => k.getBoundingClientRect().left <= x && x <= k.getBoundingClientRect().right
      );
      return key && { x, y: key.getBoundingClientRect().top + 2, label: key.textContent ?? '' };
    });
    if (!below) throw new Error('no key below the button');
    expect(await text.textContent()).not.toContain(below.label);
    await page.mouse.move(below.x, below.y, { steps: 5 });
    await page.mouse.click(below.x, below.y);
    await expect(text).toContainText(below.label);
  });

  // The preview is in `<body>`, outside the element. Its white fill once took the page's text colour,
  // light in a dark scheme, for about 1.2:1.
  test('extended-text-entry special characters: the preview reads in the dark scheme', async ({
    page,
  }) => {
    await page.goto('/extended-text-entry/source');
    await page.evaluate(() => localStorage.setItem('theme', 'dark'));
    await page.reload();
    const preview = await hoverPreview(page, await openSpecialCharacters(page));

    const contrast = await preview.evaluate((el) => {
      const luminance = (css: string) => {
        const [r, g, b] = (css.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => {
          const c = Number(v) / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const style = getComputedStyle(el.firstElementChild as Element);
      const [light, dark] = [
        luminance(getComputedStyle(el).backgroundColor),
        luminance(style.color),
      ].sort((a, b) => b - a);
      return (light + 0.05) / (dark + 0.05);
    });
    expect(contrast).toBeGreaterThanOrEqual(4.5);
  });
});

test.describe('editor toolbar tooltips under browser zoom', () => {
  for (const surface of surfaces) {
    test(`${surface.name}: grows to 200% zoom and holds that size at 400%`, async ({
      baseURL,
    }, testInfo) => {
      test.skip(testInfo.project.name !== 'chromium', 'tab zoom is a Chromium extension API');

      await withBrowserZoom(baseURL as string, testInfo, async (page, setZoom, capture) => {
        await page.goto(surface.route);
        await surface.prepare?.(page);
        const text = surface.text(page);
        await text.waitFor();
        await text.focus();
        const toolbar = page.locator(surface.toolbar).first();
        await expect(toolbar).toBeVisible();
        // No button keeps a `title`, or the browser would draw its own fixed-size tooltip too.
        await expect(toolbar.locator('[title]')).toHaveCount(0);

        const at100 = await hoverAndRead(page, toolbar);
        expect(at100.text).toBe(at100.name);
        expect(at100.inTopLayer).toBe(true);
        expect(at100.tip.height).toBeGreaterThan(10);

        await setZoom(2);
        await text.focus();
        // The CSS size stays, so the on-screen size doubles.
        const at200 = await hoverAndRead(page, toolbar);
        expect(at200.text).toBe(at200.name);
        expect(at200.tip.height).toBeCloseTo(at100.tip.height, 0);
        await capture('200.png');

        await setZoom(4);
        await text.focus();
        // The CSS size halves, so the on-screen size, CSS size times zoom, is the 200% one.
        const at400 = await hoverAndRead(page, toolbar);
        expect(at400.text).toBe(at400.name);
        expect(at400.tip.height).toBeCloseTo(at100.tip.height / 2, 0);
        await capture('400.png');

        // Beside the button, not over it, and inside the 320px page.
        const { tip, button } = at400;
        expect(tip.top >= button.bottom - 0.5 || tip.bottom <= button.top + 0.5).toBe(true);
        expect(tip.left).toBeGreaterThanOrEqual(-0.5);
        expect(tip.right).toBeLessThanOrEqual(at400.innerWidth + 0.5);

        // Escape closes it, and focus stays in the text.
        await page.keyboard.press('Escape');
        await expect(page.locator('[data-pie-tooltip]')).toHaveCount(0);
        await expect(text).toBeFocused();

        await setZoom(1);
      });
    });
  }

  // The special characters picker previews the character under the pointer, with its name.
  test('extended-text-entry special characters: the preview grows to 200% zoom and holds that size at 400%', async ({
    baseURL,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'chromium', 'tab zoom is a Chromium extension API');

    await withBrowserZoom(baseURL as string, testInfo, async (page, setZoom, capture) => {
      await page.goto('/extended-text-entry/source');
      const key = await openSpecialCharacters(page);

      const previewHeight = async () =>
        (await hoverPreview(page, key)).evaluate((el) => el.getBoundingClientRect().height);

      const at100 = await previewHeight();
      expect(at100).toBeGreaterThan(50);

      await setZoom(2);
      expect(await previewHeight()).toBeCloseTo(at100, 0);
      await capture('200.png');

      await setZoom(4);
      expect(await previewHeight()).toBeCloseTo(at100 / 2, 0);
      await capture('400.png');

      await setZoom(1);
    });
  });
});
