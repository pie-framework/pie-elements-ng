import { expect, type Locator, type Page, test } from '@playwright/test';
import { keypad } from './math-keypad-helpers';
import { mountedElement, waitForElementReady } from './test-helpers';

/**
 * Against real MathLive, Tab walks a math-templated item one response area at a time: from an
 * area into its keypad, through the keys, and on to the next area. Escape leaves the keys early.
 */

/**
 * The keypad's keys that Tab stops on. The icon keys take `tabindex="-1"` and a key the keyset
 * does not allow is disabled; Tab skips both.
 */
const tabStops = (page: Page) =>
  keypad(page).locator('button:not([disabled]):not([tabindex="-1"])');

/**
 * Native focus, as Tab gives it, then a pause: MathLive focuses its keyboard sink again 60ms after
 * the field takes focus, which would pull focus back out of a keypad a Tab moved it into.
 */
async function settleFocus(field: Locator) {
  await expect(field).toBeFocused();
  await field.page().waitForTimeout(150);
}

async function openDemo(page: Page) {
  await page.goto('/math-templated/deliver?mode=gather&role=student');
  await waitForElementReady(page);

  const fields = mountedElement(page).locator('math-field');

  // The default demo has more than one response area.
  expect(await fields.count()).toBeGreaterThan(1);

  return fields;
}

test.describe('math-templated keypad tab order', () => {
  test('Tab moves from each response area into its keypad, then to the next area', async ({
    page,
  }) => {
    const fields = await openDemo(page);
    const areas = await fields.count();

    await fields.first().evaluate((el) => HTMLElement.prototype.focus.call(el));

    for (let area = 0; area < areas; area++) {
      const keys = tabStops(page);

      await settleFocus(fields.nth(area));
      await expect(keypad(page)).toHaveCount(1);

      await page.keyboard.press('Tab');
      await expect(keys.first()).toBeFocused();

      const count = await keys.count();

      expect(count).toBeGreaterThan(1);

      for (let key = 1; key < count; key++) {
        await page.keyboard.press('Tab');
      }

      await expect(keys.last()).toBeFocused();
      await page.keyboard.press('Tab');

      if (area < areas - 1) {
        await expect(fields.nth(area + 1)).toBeFocused();
      }
    }

    // Past the last key of the last area, focus has left the item and the keypad has closed with it.
    await expect(keypad(page)).toHaveCount(0);

    for (let area = 0; area < areas; area++) {
      await expect(fields.nth(area)).not.toBeFocused();
    }
  });

  test('Escape in the keypad closes it and returns focus to its field, and Tab goes on to the next area', async ({
    page,
  }) => {
    const fields = await openDemo(page);

    await fields.first().evaluate((el) => HTMLElement.prototype.focus.call(el));
    await settleFocus(fields.first());

    await page.keyboard.press('Tab');
    await expect(tabStops(page).first()).toBeFocused();

    // Some keys in, so Escape is not leaving from the first key.
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(tabStops(page).nth(2)).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(keypad(page)).toHaveCount(0);
    await expect(fields.first()).toBeFocused();

    // MathLive's own refocus of the field, and the focus hook, open no keypad.
    await page.waitForTimeout(300);
    await expect(keypad(page)).toHaveCount(0);
    await expect(fields.first()).toBeFocused();

    // The field keeps its focus, so a click on it takes none: that click opens the keypad again.
    await fields.first().click();
    await expect(keypad(page)).toHaveCount(1);
    await expect(fields.first()).toBeFocused();

    // Escape again, then past the keys: the next Tab is the next response area, not the keypad's keys.
    await page.keyboard.press('Tab');
    await page.keyboard.press('Escape');
    await expect(keypad(page)).toHaveCount(0);
    await page.keyboard.press('Tab');
    await expect(fields.nth(1)).toBeFocused();
    await expect(keypad(page)).toHaveCount(1);
  });

  test('Shift+Tab goes from a response area to the area before it, and from a key back to its area', async ({
    page,
  }) => {
    const fields = await openDemo(page);

    await fields.nth(1).evaluate((el) => HTMLElement.prototype.focus.call(el));
    await settleFocus(fields.nth(1));
    await expect(keypad(page)).toHaveCount(1);

    // Only the focused area has a keypad, so none is in the way going back.
    await page.keyboard.press('Shift+Tab');
    await expect(fields.first()).toBeFocused();
    await expect(keypad(page)).toHaveCount(1);
    await settleFocus(fields.first());

    // From the first key, back to the field the keypad belongs to.
    await page.keyboard.press('Tab');
    await expect(tabStops(page).first()).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(fields.first()).toBeFocused();
    await expect(keypad(page)).toHaveCount(1);
  });
});
