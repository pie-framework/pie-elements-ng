import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { deliveryContainer, openDeliverRoute } from './test-helpers';

// PIE-1870: the student's typed response must stay readable on the response box under the
// pie-players colour schemes. The demo loads them from the published `@pie-players/pie-theme`, so a
// scheme change there is measured here as a host would paint it.
const require = createRequire(import.meta.url);
const SCHEMES_CSS = readFileSync(
  require.resolve('@pie-players/pie-theme/color-schemes.css'),
  'utf8'
);
const SCHEMES = [...SCHEMES_CSS.matchAll(/^\[data-color-scheme="([^"]+)"\]/gm)].map(([, id]) => id);

// PIE-1855: the light-blue fill the default theme gave the box.
const FOCUS_CHECKED_DEFAULT = 'rgb(187, 222, 251)';

type Measured = { text: string; box: string; ratio: number; schemeText: string };

async function openResponse(page: Page, scheme?: string) {
  await openDeliverRoute(page, 'extended-text-entry');
  const root = deliveryContainer(page);
  await expect(root).toBeVisible();
  // The navbar picker sets the scheme on the delivery view, an ancestor of the element, as a host does.
  if (scheme) {
    await page.getByTestId('color-scheme-select').selectOption(scheme);
    await expect(page.locator('.delivery-view')).toHaveAttribute('data-color-scheme', scheme);
  }

  const editor = root.locator('.response-area-editor [contenteditable="true"]').first();
  await expect(editor).toBeVisible();
  await editor.click();
  await page.keyboard.type('The student response');
  await expect(editor).toContainText('The student response');
  return editor;
}

// The typed text's colour, the box colour behind it (each translucent layer composited over the
// ones under it, down to the page) and their WCAG contrast, all as the browser paints them.
const measure = (editor: Locator) =>
  editor.evaluate((el): Measured => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('No 2D canvas to measure colours with');
    const rgba = (css: string) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = css;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const over = (top: number[], under: number[]) =>
      [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3])).concat(1);

    const layers: number[][] = [];
    for (let node: Element | null = el; node; node = node.parentElement) {
      const fill = rgba(getComputedStyle(node).backgroundColor);
      if (fill[3] > 0) layers.push(fill);
      if (fill[3] === 1) break;
    }
    const box = layers.reduceRight((under, top) => over(top, under), [255, 255, 255, 1]);
    const text = over(rgba(getComputedStyle(el).color), box);

    const luminance = (c: number[]) =>
      c
        .slice(0, 3)
        .map((v) => v / 255)
        .map((s) => (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4))
        .reduce((sum, s, i) => sum + s * [0.2126, 0.7152, 0.0722][i], 0);
    const [hi, lo] = [luminance(text), luminance(box)].sort((a, b) => b - a);
    const css = (c: number[]) => `rgb(${c.slice(0, 3).map(Math.round).join(', ')})`;

    return {
      text: css(text),
      box: css(box),
      ratio: (hi + 0.05) / (lo + 0.05),
      schemeText: getComputedStyle(el).getPropertyValue('--pie-text').trim(),
    };
  });

test('finds the pie-players colour schemes', () => {
  expect(SCHEMES).toHaveLength(10);
});

test('keeps the typed response at 4.5:1 on the response box under the default theme, without the light-blue fill', async ({
  page,
}) => {
  const editor = await openResponse(page);
  const measured = await measure(editor);

  expect(measured.box, JSON.stringify(measured)).not.toBe(FOCUS_CHECKED_DEFAULT);
  expect(measured.ratio, JSON.stringify(measured)).toBeGreaterThanOrEqual(4.5);
});

for (const scheme of SCHEMES) {
  test(`keeps the typed response at 4.5:1 on the response box under ${scheme}`, async ({
    page,
  }) => {
    const editor = await openResponse(page, scheme);
    const measured = await measure(editor);
    const expectedText = new RegExp(
      `\\[data-color-scheme="${scheme}"\\] \\{[^}]*--pie-text: ([^;]+);`
    ).exec(SCHEMES_CSS)?.[1];

    // The scheme reaches the editor, so the ratio below is measured under it.
    expect(measured.schemeText).toBe(expectedText);
    expect(measured.ratio, JSON.stringify(measured)).toBeGreaterThanOrEqual(4.5);
  });
}
