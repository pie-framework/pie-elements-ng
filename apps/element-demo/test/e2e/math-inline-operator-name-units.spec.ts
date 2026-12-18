import { expect, type Page, test } from '@playwright/test';
import { mathResponse } from './math-keypad-helpers';
import {
  getSessionState,
  mountedElement,
  switchTab,
  switchToEvaluate,
  updateModelInSource,
  waitForElementReady,
} from './test-helpers';

/**
 * Against real MathLive, a unit typed after a number is saved as an operator name, `5cm` as
 * `5\operatorname{\mathrm{cm}}`, and still scores against a key that holds the letters, as MathQuill
 * saved them (PIE-1828). It scored 0.
 */

const MODEL = {
  id: '1',
  element: 'math-inline',
  equationEditor: 3,
  responseType: 'Advanced Multi',
  expression: '{{response}}',
  responses: [
    {
      id: '1',
      answer: '5cm',
      validation: 'literal',
      allowTrailingZeros: false,
      ignoreOrder: false,
      alternates: {},
    },
  ],
};

/** Types `answer` into the response with the keyboard, then shows the item to the scorer. */
async function answerAndEvaluate(page: Page, answer: string, saved: string) {
  await page.goto('/math-inline/source?mode=gather&role=student');
  await updateModelInSource(page, MODEL);
  await switchTab(page, 'deliver');
  await waitForElementReady(page);
  const field = mathResponse(mountedElement(page));

  await field.evaluate((el) => HTMLElement.prototype.focus.call(el));
  // MathLive focuses its keyboard sink again 60ms after the field takes focus.
  await page.waitForTimeout(150);
  await page.keyboard.type(answer);

  await expect
    .poll(async () => (await getSessionState(page))?.completeAnswer, { timeout: 10_000 })
    .toBe(saved);

  await switchToEvaluate(page);
  await waitForElementReady(page);
}

/**
 * The colour evaluate frames the answer box with, as [red, green, blue]: the correct colour is a
 * green (`#208537` by default), the incorrect one an amber (`#a65f00`).
 */
async function answerBoxColor(page: Page): Promise<number[]> {
  const box = mountedElement(page).locator('.ML__box').first();
  await expect(box).toBeVisible();
  const color = await box.evaluate((node) => getComputedStyle(node).borderTopColor);
  return (color.match(/\d+/g) ?? []).slice(0, 3).map(Number);
}

test.describe('math-inline unit typed after a number', () => {
  test('scores 5cm as correct against the key 5cm', async ({ page }) => {
    await answerAndEvaluate(page, '5cm', '5\\operatorname{\\mathrm{cm}}');
    await expect
      .poll(async () => {
        const [red, green] = await answerBoxColor(page);
        return green > red;
      })
      .toBe(true);
  });

  test('still scores 5mm as wrong', async ({ page }) => {
    await answerAndEvaluate(page, '5mm', '5\\operatorname{\\mathrm{mm}}');
    await expect
      .poll(async () => {
        const [red, green] = await answerBoxColor(page);
        return red > green;
      })
      .toBe(true);
  });
});
