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
 * Against real MathLive, typed `pi`, `!=` and `+-` are saved as `\pi`, `\ne` and `\pm`, and still
 * score against a key that holds the characters, as MathQuill saved them (PIE-1830). They scored 0.
 */

const model = (answer: string, validation: 'literal' | 'symbolic') => ({
  id: '1',
  element: 'math-inline',
  equationEditor: 3,
  responseType: 'Advanced Multi',
  expression: '{{response}}',
  responses: [
    {
      id: '1',
      answer,
      validation,
      allowTrailingZeros: false,
      ignoreOrder: false,
      alternates: {},
    },
  ],
});

/** Types `answer` into the response with the keyboard, then shows the item to the scorer. */
async function answerAndEvaluate(
  page: Page,
  key: ReturnType<typeof model>,
  answer: string,
  saved: string
) {
  await page.goto('/math-inline/source?mode=gather&role=student');
  await updateModelInSource(page, key);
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
 * Whether evaluate frames the answer box in the correct colour, a green (`#208537` by default),
 * rather than the incorrect one, an amber (`#a65f00`).
 */
async function markedCorrect(page: Page): Promise<boolean> {
  const box = mountedElement(page).locator('.ML__box').first();
  await expect(box).toBeVisible();
  const color = await box.evaluate((node) => getComputedStyle(node).borderTopColor);
  const [red, green] = (color.match(/\d+/g) ?? []).slice(0, 2).map(Number);
  return green > red;
}

const TYPED: Array<{
  key: string;
  validation: 'literal' | 'symbolic';
  typed: string;
  saved: string;
}> = [
  { key: '2pi', validation: 'literal', typed: '2pi', saved: '2\\pi' },
  { key: 'x!=3', validation: 'literal', typed: 'x!=3', saved: 'x\\ne3' },
  { key: 'x=+-3', validation: 'symbolic', typed: 'x=+-3', saved: 'x=\\pm3' },
  { key: 'c=\\frac{pi}{b}', validation: 'symbolic', typed: 'c=pi/b', saved: 'c=\\frac{\\pi}{b}' },
];

test.describe('math-inline pi, != and +- typed in MathLive', () => {
  for (const { key, validation, typed, saved } of TYPED) {
    test(`scores ${typed} as correct against the ${validation} key ${key}`, async ({ page }) => {
      await answerAndEvaluate(page, model(key, validation), typed, saved);
      await expect.poll(() => markedCorrect(page)).toBe(true);
    });
  }

  test('scores x=+-4 as wrong against the symbolic key x=\\pm3', async ({ page }) => {
    await answerAndEvaluate(page, model('x=\\pm3', 'symbolic'), 'x=+-4', 'x=\\pm4');
    await expect.poll(() => markedCorrect(page)).toBe(false);
  });
});
