import { test, expect, type Locator } from '@playwright/test';
import {
  deliveryContainer,
  getModelFromSource,
  switchTab,
  updateModelInSource,
} from './test-helpers';

type Box = { x: number; y: number; width: number; height: number };

async function boxOf(locator: Locator): Promise<Box> {
  await locator.waitFor({ state: 'visible' });
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error('No bounding box');
  }
  return box;
}

// The pool shows where choicesPosition puts it through the DOM order, not a reversed flex direction,
// so the tab path, the reading order and text-to-speech meet the choices where they show.
test.describe('drag-in-the-blank: choicesPosition', () => {
  for (const [position, choicesFirst] of [
    ['above', true],
    ['below', false],
    ['left', true],
    ['right', false],
  ] as const) {
    test(`${position} puts the choices there on screen and in the DOM`, async ({ page }) => {
      await page.goto('/drag-in-the-blank/source?demo=basic-sentence');
      await page.locator('[data-testid="source-editor"]').waitFor({ timeout: 60_000 });
      await updateModelInSource(page, {
        ...(await getModelFromSource(page)),
        choicesPosition: position,
      });
      await switchTab(page, 'deliver');
      const root = deliveryContainer(page);
      const choice = root.locator('.MuiChip-root', { hasText: 'Jupiter' });
      const markup = root.getByText('is the largest planet').first();

      const pool = await boxOf(choice);
      const text = await boxOf(markup);
      const shown = {
        above: pool.y + pool.height <= text.y,
        below: text.y + text.height <= pool.y,
        left: pool.x + pool.width <= text.x,
        right: text.x + text.width <= pool.x,
      };
      expect(shown[position]).toBe(true);

      const precedesMarkup = await choice.evaluate(
        (node, other) =>
          !!(node.compareDocumentPosition(other as Node) & Node.DOCUMENT_POSITION_FOLLOWING),
        await markup.elementHandle()
      );
      expect(precedesMarkup).toBe(choicesFirst);
    });
  }

  // Text's own width is its longest line unwrapped, so a row that wrapped on that would stack the
  // choices under any paragraph, however wide the column.
  test('right keeps the choices beside a long paragraph in a wide column', async ({ page }) => {
    await page.goto('/drag-in-the-blank/source?demo=basic-sentence');
    await page.locator('[data-testid="source-editor"]').waitFor({ timeout: 60_000 });
    const model = await getModelFromSource(page);
    await updateModelInSource(page, {
      ...model,
      choicesPosition: 'right',
      markup: `${model.markup}<p>${'The planets keep to their orbits around the sun. '.repeat(12)}</p>`,
    });
    await switchTab(page, 'deliver');
    const root = deliveryContainer(page);
    const pool = await boxOf(root.locator('.MuiChip-root', { hasText: 'Jupiter' }));
    const text = await boxOf(root.getByText('is the largest planet').first());

    expect(text.x + text.width).toBeLessThanOrEqual(pool.x);
  });

  // Beside markup too wide for the column the choices take a line of their own, rather than being
  // pushed out of view or painted over by the markup (PIE-1773). The test above is the wide-column
  // control: there they stay beside it.
  for (const [position, choicesFirst] of [
    ['left', true],
    ['right', false],
  ] as const) {
    test(`${position} moves the choices onto their own line in a column too narrow for both`, async ({
      page,
    }) => {
      await page.goto('/drag-in-the-blank/source?demo=basic-sentence');
      await page.locator('[data-testid="source-editor"]').waitFor({ timeout: 60_000 });
      const model = await getModelFromSource(page);
      await updateModelInSource(page, {
        ...model,
        choicesPosition: position,
        markup: `${model.markup}<div style="min-width: 530px">A row held at a fixed width.</div>`,
      });
      await switchTab(page, 'deliver');
      const root = deliveryContainer(page);
      await root.evaluate((element) => {
        (element as HTMLElement).style.width = '270px';
      });
      const pool = await boxOf(root.locator('.MuiChip-root', { hasText: 'Jupiter' }));
      const text = await boxOf(root.getByText('is the largest planet').first());
      const row = await boxOf(root.getByText('A row held at a fixed width.'));

      if (choicesFirst) {
        expect(pool.y + pool.height).toBeLessThanOrEqual(text.y);
      } else {
        expect(row.y + row.height).toBeLessThanOrEqual(pool.y);
      }
      // The pool shares no line with the wide row, so nothing in the markup paints over a choice.
      expect(pool.y + pool.height <= row.y || row.y + row.height <= pool.y).toBe(true);
    });
  }
});
