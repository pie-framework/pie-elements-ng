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
 * Against real MathLive, an interval typed with `[` is saved as `\left\lbrack…` and still scores as
 * correct against a key stored as `\left[…` (PIE-1827). Intervals match only as the exact text, so
 * the MathLive spelling scored 0. The key is production item efd3df49's.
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
      answer: '\\left[-3,2\\right)',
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

test.describe('math-inline interval typed with a square bracket', () => {
  test('scores the interval MathLive saves with \\lbrack as correct', async ({ page }) => {
    await answerAndEvaluate(page, '[-3,2)', '\\left\\lbrack-3,2\\right)');
    await expect
      .poll(async () => {
        const [red, green] = await answerBoxColor(page);
        return green > red;
      })
      .toBe(true);
  });

  test('still scores the open interval as wrong', async ({ page }) => {
    await answerAndEvaluate(page, '(-3,2)', '\\left(-3,2\\right)');
    await expect
      .poll(async () => {
        const [red, green] = await answerBoxColor(page);
        return red > green;
      })
      .toBe(true);
  });
});
