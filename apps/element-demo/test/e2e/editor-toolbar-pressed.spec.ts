/**
 * PIE-1869: toolbar buttons take the design ink with no theme and the theme's text otherwise, and a
 * pressed one adds a fill and an inset ring.
 */
import { expect, type Locator, type Page, test } from '@playwright/test';

type RGB = number[];

// A computed `rgb()` or `color(srgb ...)` as 0-255 channels.
const channels = (css: string): RGB => {
  const srgb = /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/.exec(css);
  return srgb
    ? srgb.slice(1).map((c) => Number(c) * 255)
    : (css.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
};
const mix = (a: RGB, b: RGB, share: number) => a.map((c, i) => c * share + b[i] * (1 - share));
// render-ui's color.editorToolbar() over a page colour.
const toolbarOver = (page: RGB) => mix([127, 127, 127], page, 0.125);

const expectColour = (css: string, expected: RGB) => {
  const actual = channels(css);
  expect(actual, css).toHaveLength(3);
  for (const [i, c] of actual.entries()) {
    expect(Math.abs(c - expected[i]), css).toBeLessThanOrEqual(1);
  }
};

const DARK_TEXT = [226, 232, 240];
const ROSE_PAGE = [255, 204, 221];

const themes = [
  { name: 'no theme', tokens: {}, ink: [73, 91, 143], pressed: [179, 183, 197] },
  {
    name: 'the dark preset',
    tokens: {
      '--pie-text': '#e2e8f0',
      '--pie-background': '#1a202c',
      '--pie-fixed-hue-collapse': '0%',
    },
    ink: DARK_TEXT,
    pressed: mix(DARK_TEXT, toolbarOver([26, 32, 44]), 0.25),
  },
  {
    name: 'black-on-rose',
    tokens: {
      '--pie-text': '#000000',
      '--pie-background': '#ffccdd',
      '--pie-fixed-hue-collapse': '100%',
    },
    ink: [0, 0, 0],
    pressed: mix([0, 0, 0], toolbarOver(ROSE_PAGE), 0.25),
  },
];

type Surface = { name: string; route: string; text: (page: Page) => Locator; toolbar: string };

const REACT = { toolbar: '.pie-toolbar.focused' };
const SVELTE = {
  route: '/simple-cloze/author',
  text: (page: Page) => page.locator('.pie-editable-html [contenteditable="true"]').first(),
  toolbar: '.pie-editable-html .toolbar.focused',
};

const surfaces: Surface[] = [
  {
    ...REACT,
    name: 'extended-text-entry response (React editor)',
    route: '/extended-text-entry/deliver?mode=gather&role=student',
    text: (page) => page.locator('[contenteditable="true"]').first(),
  },
  { ...SVELTE, name: 'simple-cloze authoring field (Svelte editor)' },
];

const alignmentMenus: Array<
  Surface & {
    open: (toolbar: Locator) => Promise<void>;
    /** The option for the field's current alignment, then another. */
    options: (toolbar: Locator) => [Locator, Locator];
  }
> = [
  {
    ...REACT,
    name: 'passage authoring field (React editor)',
    route: '/passage/author',
    text: (page) => page.locator('[contenteditable="true"]').nth(1),
    open: (bar) => bar.getByRole('button', { name: 'Text alignment' }).click(),
    options: (bar) => [
      bar.getByRole('button', { name: 'Align to start', exact: true }),
      bar.getByRole('button', { name: 'Center', exact: true }),
    ],
  },
  {
    ...SVELTE,
    name: 'simple-cloze authoring field (Svelte editor)',
    open: (bar) => bar.locator('.align-dropdown > button').click(),
    options: (bar) => [
      bar.getByRole('button', { name: 'Align Left' }),
      bar.getByRole('button', { name: 'Align Center' }),
    ],
  },
];

const look = (button: Locator) =>
  button.evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      pressed: el.getAttribute('aria-pressed'),
      color: style.color,
      background: style.backgroundColor,
      shadow: style.boxShadow,
      radius: style.borderRadius,
    };
  });

async function openToolbar(page: Page, surface: Surface, tokens: Record<string, string>) {
  await page.goto(surface.route);
  const text = surface.text(page);
  await text.waitFor({ timeout: 60_000 });
  await text.focus();
  const toolbar = page.locator(surface.toolbar).first();
  await expect(toolbar).toBeVisible();
  // On the toolbar's parent, under whatever theme the demo page sets.
  await toolbar.evaluate((el, values) => {
    for (const [token, value] of Object.entries(values))
      el.parentElement?.style.setProperty(token, value);
  }, tokens);
  return toolbar;
}

async function expectPressedLook(button: Locator, ink: RGB, fill: RGB) {
  const pressed = await look(button);
  expect(pressed.pressed).toBe('true');
  expectColour(pressed.color, ink);
  expectColour(pressed.background, fill);
  expect(pressed.shadow).toBe(`${pressed.color} 0px 0px 0px 1.5px inset`);
  expect(pressed.radius).toBe('4px');
}

async function expectRestLook(button: Locator, ink: RGB) {
  const rest = await look(button);
  expect(rest.pressed).toBe('false');
  expectColour(rest.color, ink);
  expect(rest.background).toBe('rgba(0, 0, 0, 0)');
  expect(rest.shadow).toBe('none');
}

test.describe('editor toolbar pressed buttons', () => {
  for (const surface of surfaces) {
    for (const theme of themes) {
      test(`${surface.name}: under ${theme.name}, Bold pressed and Italic not`, async ({
        page,
      }) => {
        const toolbar = await openToolbar(page, surface, theme.tokens);
        const bold = toolbar.getByRole('button', { name: 'Bold', exact: true });
        const italic = toolbar.getByRole('button', { name: 'Italic', exact: true });

        await bold.click();
        await page.mouse.move(0, 0);
        await expect(bold).toHaveAttribute('aria-pressed', 'true');

        await expectPressedLook(bold, theme.ink, theme.pressed);
        await expectRestLook(italic, theme.ink);
      });
    }
  }

  for (const menu of alignmentMenus) {
    test(`${menu.name}: the alignment menu presses the current alignment`, async ({ page }) => {
      const [theme] = themes;
      const toolbar = await openToolbar(page, menu, theme.tokens);
      await menu.open(toolbar);
      const [current, other] = menu.options(toolbar);
      await expect(current).toBeVisible();
      await page.mouse.move(0, 0);

      await expectPressedLook(current, theme.ink, theme.pressed);
      await expectRestLook(other, theme.ink);
    });
  }

  const presses: Array<Surface & { press: (toolbar: Locator) => Promise<[Locator, Locator]> }> = [
    ...surfaces.map((surface) => ({
      ...surface,
      press: async (bar: Locator): Promise<[Locator, Locator]> => {
        const bold = bar.getByRole('button', { name: 'Bold', exact: true });
        await bold.click();
        return [bold, bar.getByRole('button', { name: 'Italic', exact: true })];
      },
    })),
    ...alignmentMenus.map((menu) => ({
      ...menu,
      name: `${menu.name}, alignment menu`,
      press: async (bar: Locator) => {
        await menu.open(bar);
        return menu.options(bar);
      },
    })),
  ];

  for (const surface of presses) {
    test(`${surface.name}: in high-contrast mode a pressed button takes the system highlight`, async ({
      page,
      browserName,
    }) => {
      test.skip(browserName !== 'chromium', 'Playwright emulates forced colours in Chromium');
      await page.emulateMedia({ forcedColors: 'active' });
      const toolbar = await openToolbar(page, surface, {});
      const [pressed, other] = await surface.press(toolbar);
      await expect(pressed).toHaveAttribute('aria-pressed', 'true');
      await page.mouse.move(0, 0);

      const highlight = await page.evaluate(() => {
        const probe = document.createElement('div');
        probe.style.cssText = 'background: Highlight; color: HighlightText';
        document.body.append(probe);
        const { backgroundColor, color } = getComputedStyle(probe);
        probe.remove();
        return { background: backgroundColor, color };
      });
      const [on, off] = [await look(pressed), await look(other)];
      expect({ background: on.background, color: on.color }).toEqual(highlight);
      // Still transparent: forced colours keep a fill's alpha.
      expect(off.background).toMatch(/^rgba\(.*, 0\)$/);
      expect(off.color).not.toBe(highlight.color);
    });
  }
});
