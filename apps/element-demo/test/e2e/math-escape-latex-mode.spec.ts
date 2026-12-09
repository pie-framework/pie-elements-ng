import { expect, type Page, test } from '@playwright/test';
import { keypad, mathResponse, shownText } from './math-keypad-helpers';
import { deliveryContainer, openDeliverRoute } from './test-helpers';

/**
 * Escape in an answer field switches MathLive to LaTeX mode and back. Leaving LaTeX mode used to
 * select the answer block itself (or the item after it), outside anywhere that can be typed in:
 * the next Escape threw from MathLive's `switchMode` and deleted the block.
 */

const ELEMENTS = ['math-inline', 'math-templated'] as const;

/** The answer blocks in the first field, and its mode. */
const fieldState = (page: Page) =>
  mathResponse(deliveryContainer(page)).evaluate((field: any) => ({
    mode: field.mode as string,
    blocks: (field.getPrompts() as string[]).length,
  }));

async function open(page: Page, element: (typeof ELEMENTS)[number]) {
  const errors: string[] = [];

  page.on('pageerror', (error) => errors.push(error.message));

  await openDeliverRoute(page, element);

  const response = mathResponse(deliveryContainer(page));

  await response.click();
  await expect(response).toBeFocused();
  // MathLive refocuses its keyboard sink 60ms after the field takes focus.
  await page.waitForTimeout(150);

  return { response, errors };
}

for (const element of ELEMENTS) {
  test.describe(element, () => {
    test('Escape toggles LaTeX mode without an error, however many times it is pressed', async ({
      page,
    }) => {
      const { errors } = await open(page, element);

      for (const mode of ['latex', 'math', 'latex', 'math', 'latex']) {
        await page.keyboard.press('Escape');
        await expect.poll(async () => (await fieldState(page)).mode).toBe(mode);
      }

      expect(errors).toEqual([]);
      expect((await fieldState(page)).blocks).toBe(1);
    });

    test('Escape twice leaves the caret in the answer block, so the next key is typed into it', async ({
      page,
    }) => {
      const { response, errors } = await open(page, element);

      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
      await expect.poll(async () => (await fieldState(page)).mode).toBe('math');

      await page.keyboard.press('3');
      await expect.poll(() => shownText(response)).toBe('3');
      expect(errors).toEqual([]);
    });

    test('Escape twice keeps the caret after what was typed', async ({ page }) => {
      const { response, errors } = await open(page, element);

      await page.keyboard.press('2');
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
      await expect.poll(async () => (await fieldState(page)).mode).toBe('math');

      await page.keyboard.press('3');
      await expect.poll(() => shownText(response)).toBe('23');
      expect(errors).toEqual([]);
    });

    test('Escape on a keypad key that finishes a LaTeX command leaves the caret in the answer block', async ({
      page,
    }) => {
      const { response, errors } = await open(page, element);

      await page.keyboard.press('Escape');
      await expect.poll(async () => (await fieldState(page)).mode).toBe('latex');

      // math-inline's ArrowDown moves into the keypad from LaTeX mode, and so opens it if closed;
      // math-templated's keypad is open, and its keys are tab stops.
      if (element === 'math-inline') {
        await page.keyboard.press('ArrowDown');
      } else {
        await keypad(page).locator('button:not([disabled]):not([tabindex="-1"])').first().focus();
      }

      await expect(keypad(page).locator('button:focus')).toHaveCount(1);
      await page.keyboard.press('Escape');
      await expect.poll(async () => (await fieldState(page)).mode).toBe('math');

      // Typed with the key still focused, which the keypad forwards to the field.
      await page.keyboard.press('7');
      await expect.poll(() => shownText(response)).toBe('7');
      expect(errors).toEqual([]);
    });
  });
}
