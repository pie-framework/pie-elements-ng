import { test, expect, type Locator } from '@playwright/test';
import {
  DND_DRAGGABLE,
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

  // A pool whose chips would make one row wider than the column beside the markup still sits beside
  // it at desktop width, its chips wrapping into rows as they always did. A row that wrapped on the
  // pool's one-row width would drop it below (or above) the markup in a column with room for both.
  const MORE_CHOICES = ['Venus', 'Earth', 'Uranus', 'Neptune', 'Pluto', 'Ceres', 'Eris', 'Titan'];
  for (const position of ['left', 'right'] as const) {
    for (const [width, count] of [
      [900, 8],
      [900, 12],
      [1248, 12],
    ] as const) {
      test(`${position} keeps ${count} choices beside the markup in a ${width}px column`, async ({
        page,
      }) => {
        await page.goto('/drag-in-the-blank/source?demo=basic-sentence');
        await page.locator('[data-testid="source-editor"]').waitFor({ timeout: 60_000 });
        const model = await getModelFromSource(page);
        const extra = MORE_CHOICES.slice(0, count - model.choices.length).map((value, index) => ({
          id: String(100 + index),
          value,
        }));
        await updateModelInSource(page, {
          ...model,
          choices: [...model.choices, ...extra],
          choicesPosition: position,
        });
        await switchTab(page, 'deliver');
        const root = deliveryContainer(page);
        await root.locator('.MuiChip-root', { hasText: extra[extra.length - 1].value }).waitFor();
        await root.evaluate((element, w) => {
          (element as HTMLElement).style.width = `${w}px`;
        }, width);

        // The pool and the markup are the two children of the row that hold the chips and the text.
        const { pool, markup } = await root.evaluate((container) => {
          const chip = [...container.querySelectorAll('.MuiChip-root')].find((node) =>
            (node.textContent ?? '').includes('Jupiter')
          ) as HTMLElement;
          let poolNode: HTMLElement = chip;
          while (
            poolNode.parentElement &&
            !(poolNode.parentElement.textContent ?? '').includes('is the largest planet')
          ) {
            poolNode = poolNode.parentElement;
          }
          const row = poolNode.parentElement as HTMLElement;
          const markupNode = [...row.children].find(
            (node) =>
              node !== poolNode &&
              getComputedStyle(node).position !== 'absolute' &&
              (node.textContent ?? '').includes('is the largest planet')
          ) as HTMLElement;
          const rect = (node: HTMLElement) => {
            const { x, y, width, height } = node.getBoundingClientRect();
            return { x, y, width, height };
          };
          return { pool: rect(poolNode), markup: rect(markupNode) };
        });

        // On one line: the two overlap vertically, and the pool is on its own side of the markup.
        expect(pool.y < markup.y + markup.height && markup.y < pool.y + pool.height).toBe(true);
        if (position === 'left') {
          expect(pool.x + pool.width).toBeLessThanOrEqual(markup.x);
        } else {
          expect(markup.x + markup.width).toBeLessThanOrEqual(pool.x);
        }
      });
    }
  }

  // A choice can't wrap inside its chip, so beside the markup the pool is never narrower than its
  // widest choice; where the markup and that choice no longer fit side by side, the row wraps instead.
  // A pool narrower than a long word let the chip spill past both its sides and out of the column.
  const LONG_CHOICES = [
    'Electroencephalographically',
    'Counterrevolutionaries',
    'Photosynthesis',
    'Characteristics',
  ];
  for (const position of ['left', 'right'] as const) {
    for (const width of [720, 640, 480]) {
      test(`${position} keeps long choices whole inside the pool in a ${width}px column`, async ({
        page,
      }) => {
        await page.goto('/drag-in-the-blank/source?demo=basic-sentence');
        await page.locator('[data-testid="source-editor"]').waitFor({ timeout: 60_000 });
        const model = await getModelFromSource(page);
        await updateModelInSource(page, {
          ...model,
          choices: [
            ...model.choices,
            ...LONG_CHOICES.map((value, index) => ({ id: String(200 + index), value })),
          ],
          choicesPosition: position,
        });
        await switchTab(page, 'deliver');
        const root = deliveryContainer(page);
        await root.locator(DND_DRAGGABLE, { hasText: LONG_CHOICES[0] }).waitFor();
        await root.evaluate((element, w) => {
          (element as HTMLElement).style.width = `${w}px`;
        }, width);

        const { column, pool, chips } = await root.evaluate((container, draggable) => {
          const rect = (node: Element) => {
            const { left, right } = node.getBoundingClientRect();
            return { left, right };
          };
          const tiles = [...container.querySelectorAll(draggable)];
          let poolNode = tiles[0] as HTMLElement;
          while (
            poolNode.parentElement &&
            !(poolNode.parentElement.textContent ?? '').includes('is the largest planet')
          ) {
            poolNode = poolNode.parentElement;
          }
          return {
            column: rect(container),
            pool: rect(poolNode),
            chips: tiles
              .filter((tile) => poolNode.contains(tile))
              .map((tile) => ({ text: (tile.textContent ?? '').trim(), ...rect(tile) })),
          };
        }, DND_DRAGGABLE);

        expect(chips.map((chip) => chip.text)).toEqual(expect.arrayContaining(LONG_CHOICES));
        const outside = chips.filter(
          (chip) =>
            chip.left < Math.max(pool.left, column.left) - 0.5 ||
            chip.right > Math.min(pool.right, column.right) + 0.5
        );
        expect(outside.map((chip) => chip.text)).toEqual([]);
      });
    }
  }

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
