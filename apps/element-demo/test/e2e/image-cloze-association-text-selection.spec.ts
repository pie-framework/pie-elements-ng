import { test, expect, type Page } from '@playwright/test';
import { deliveryContainer, openDeliverRoute } from './test-helpers';
import { supportsTrustedTouch, touchLongPress } from './touch-helpers';

/**
 * A choice's text can be selected with a mouse, such as for a dictionary or a highlighter, and not by
 * holding a finger on it, whichever is the device's main pointer: a laptop with a touchscreen reports a
 * mouse, and a tablet with a trackpad a finger.
 */
const grass = (page: Page) =>
  deliveryContainer(page)
    .getByRole('button', { name: 'Answer choice: grass', exact: true })
    .getByText('grass', { exact: true });

const selectedText = (page: Page) =>
  page.evaluate(() => window.getSelection()?.toString().trim() ?? '');

for (const { mainPointer, hasTouch } of [
  { mainPointer: 'mouse', hasTouch: false },
  { mainPointer: 'finger', hasTouch: true },
]) {
  test.describe(`image-cloze-association: selecting the text of a choice, main pointer a ${mainPointer}`, () => {
    test.use({ hasTouch });

    test.beforeEach(async ({ page }) => {
      test.skip(
        !(await supportsTrustedTouch(page)),
        'Playwright can hold a finger in Chromium only'
      );
      await openDeliverRoute(page, 'image-cloze-association', 'venn');
      expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(hasTouch);
    });

    test('a mouse selects a word, also after a finger has touched the choice', async ({ page }) => {
      await grass(page).dblclick();
      await expect.poll(() => selectedText(page)).toBe('grass');

      await page.evaluate(() => getSelection()?.removeAllRanges());
      await touchLongPress(page, grass(page));
      await grass(page).dblclick();
      await expect.poll(() => selectedText(page)).toBe('grass');
    });

    test('a finger held on it selects nothing', async ({ page }) => {
      await touchLongPress(page, grass(page));
      await page.waitForTimeout(750);

      expect(await selectedText(page)).toBe('');
    });
  });
}
