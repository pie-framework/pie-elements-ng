import { expect, type Locator, type Page, test } from '@playwright/test';
import { keypad, mathResponse, mathValue } from './math-keypad-helpers';
import {
  getSessionState,
  mountedElement,
  switchTab,
  updateModelInSource,
  waitForElementReady,
} from './test-helpers';

/**
 * Against real MathLive, the keypad's comparison keys store the sign itself, as MathQuill did and
 * as typing it does (PIE-1789). They stored `\lt` and `\gt`, and an answer of just the sign scored
 * as wrong: the scorer can't parse a sign alone, so only the exact text matched.
 */

/**
 * Native focus, then a pause: MathLive focuses its keyboard sink again 60ms after the field takes
 * focus.
 */
async function focusField(field: Locator) {
  await field.evaluate((el) => HTMLElement.prototype.focus.call(el));
  await field.page().waitForTimeout(150);
  await expect(keypad(field.page())).toHaveCount(1);
}

const pressKey = (page: Page, name: RegExp) =>
  keypad(page).getByRole('button', { name }).first().click();

const expectStored = (page: Page, value: string) =>
  expect.poll(async () => mathValue(await getSessionState(page)), { timeout: 10_000 }).toBe(value);

const SIGNS: Array<[RegExp, string]> = [
  [/^less than$/i, '<'],
  [/^greater than$/i, '>'],
];

test.describe('keypad comparison signs', () => {
  for (const [name, sign] of SIGNS) {
    test(`math-inline stores ${sign} for the ${name.source} key`, async ({ page }) => {
      // The default demo's grade 3 keypad has both comparison keys.
      await page.goto('/math-inline/deliver?mode=gather&role=student');
      await waitForElementReady(page);
      const field = mathResponse(mountedElement(page));

      await focusField(field);
      await pressKey(page, name);
      await expectStored(page, sign);
    });

    test(`math-templated stores ${sign} for the ${name.source} key`, async ({ page }) => {
      await page.goto('/math-templated/source?mode=gather&role=student');
      await updateModelInSource(page, {
        id: '1',
        element: 'math-templated',
        equationEditor: 3,
        markup: '<p>3 {{0}} 5</p>',
        responses: {
          0: {
            answer: sign,
            id: '1',
            validation: 'literal',
            allowTrailingZeros: false,
            ignoreOrder: false,
            alternates: {},
          },
        },
      });
      await switchTab(page, 'deliver');
      await waitForElementReady(page);
      const field = mathResponse(mountedElement(page));

      await focusField(field);
      await pressKey(page, name);
      await expectStored(page, sign);
    });
  }
});
