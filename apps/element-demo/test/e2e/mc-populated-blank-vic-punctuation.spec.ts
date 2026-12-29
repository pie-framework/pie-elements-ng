/**
 * The vic sheets give the blank a 6px margin against the words around it.
 * Punctuation takes none: it sits against the blank as it does against a typed
 * word (PIE-1824).
 */

import { type Page, expect, test } from '@playwright/test';

/** Distances in px from the blank's box to the characters either side of it. */
async function gaps(page: Page, customType: string, template: string) {
  await page.goto(
    '/mc-populated-blank/deliver?mode=gather&role=student&demo=variant-sr-vic&player=esm'
  );
  await page.waitForSelector('.pie-blank-slot', { timeout: 20_000 });
  await page.evaluate(
    ([customType, template]) => {
      const root = document.querySelector('.mc-populated-blank-root') as HTMLElement;
      let el = root as HTMLElement & { model?: Record<string, unknown> };
      while (!el.model) el = el.parentElement as HTMLElement;
      el.model = { ...el.model, customType, template };
    },
    [customType, template]
  );
  await page.waitForSelector(`.variant-${customType.replace('_', '-')}`);
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate(() => {
    const line = document.querySelector('.pie-template-line') as HTMLElement;
    const slot = line.querySelector('.pie-blank-slot') as HTMLElement;
    const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    let before: DOMRect | undefined;
    let after: DOMRect | undefined;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (slot.contains(node) || !node.textContent) continue;
      const isBefore = slot.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_PRECEDING;
      if (!isBefore && after) break;
      const at = isBefore ? node.textContent.length - 1 : 0;
      const range = document.createRange();
      range.setStart(node, at);
      range.setEnd(node, at + 1);
      if (isBefore) before = range.getBoundingClientRect();
      else after = range.getBoundingClientRect();
    }
    const box = slot.getBoundingClientRect();
    return {
      before: Math.round(box.left - (before as DOMRect).right),
      after: Math.round((after as DOMRect).left - box.right),
    };
  });
}

for (const customType of ['sr-vic', 'sel_vic']) {
  test.describe(customType, () => {
    test('closing punctuation touches the blank', async ({ page }) => {
      expect(await gaps(page, customType, '<p>and wild {{blank}}.</p>')).toEqual({
        before: 6,
        after: 0,
      });
    });

    test('opening punctuation touches the blank', async ({ page }) => {
      expect(await gaps(page, customType, '<p>and ({{blank}} wild</p>')).toEqual({
        before: 0,
        after: 6,
      });
    });
  });
}
