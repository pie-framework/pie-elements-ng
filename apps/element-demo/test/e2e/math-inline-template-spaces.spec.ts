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
 * Against real MathLive, an Advanced Multi answer in an expression that starts with a space is saved
 * with that space, and still scores as correct (PIE-1826). The answer `=-6.07` is compared as text,
 * so ` =-6.07` scored 0. The model is production item 5476458's.
 */

const MODEL = {
  id: '1',
  element: 'math-inline',
  equationEditor: 3,
  responseType: 'Advanced Multi',
  expression: ' {{response}}',
  responses: [
    {
      id: '1',
      answer: '=-6.07',
      validation: 'literal',
      allowTrailingZeros: false,
      ignoreOrder: false,
      alternates: {},
    },
  ],
};

/** Types `answer` into the response with the keyboard, then shows the item to the scorer. */
async function answerAndEvaluate(page: Page, answer: string) {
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
    .toBe(` ${answer}`);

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

test.describe('math-inline expression with a space before its response box', () => {
  test('scores the answer saved with that space as correct', async ({ page }) => {
    await answerAndEvaluate(page, '=-6.07');
    await expect
      .poll(async () => {
        const [red, green] = await answerBoxColor(page);
        return green > red;
      })
      .toBe(true);
  });

  test('still scores a wrong answer as wrong', async ({ page }) => {
    await answerAndEvaluate(page, '=-6.08');
    await expect
      .poll(async () => {
        const [red, green] = await answerBoxColor(page);
        return red > green;
      })
      .toBe(true);
  });
});
