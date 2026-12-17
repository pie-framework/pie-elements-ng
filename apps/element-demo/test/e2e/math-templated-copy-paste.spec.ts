import { expect, type Locator, type Page, test } from '@playwright/test';
import {
  getSessionState,
  mountedElement,
  switchTab,
  switchToEvaluate,
  updateModelInSource,
  waitForElementReady,
} from './test-helpers';

/**
 * Against real MathLive, an answer copied out of one math-templated response area and pasted into
 * another is saved as the answer alone (PIE-1829). With nothing selected, MathLive copies the whole
 * field, so the copy held the response area itself, and the paste saved
 * `\MathQuillMathField[r0]{\frac{1}{2}}` in the second area, which scored 0. Cmd+A selected nothing.
 */

const KEY = {
  answer: '\\frac{1}{2}',
  id: '1',
  validation: 'symbolic',
  allowTrailingZeros: false,
  ignoreOrder: false,
  alternates: {},
};

const MODEL = {
  id: '1',
  element: 'math-templated',
  equationEditor: 3,
  markup: '<p>{{0}} and {{1}}</p>',
  responses: { 0: KEY, 1: { ...KEY } },
};

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

async function openItem(page: Page) {
  await page.goto('/math-templated/source?mode=gather&role=student');
  await updateModelInSource(page, MODEL);
  await switchTab(page, 'deliver');
  await waitForElementReady(page);

  const areas = mountedElement(page).locator('math-field');

  await expect(areas).toHaveCount(2);

  return areas;
}

async function focusArea(area: Locator) {
  await area.evaluate((el) => HTMLElement.prototype.focus.call(el));
  // MathLive focuses its keyboard sink again 60ms after the field takes focus.
  await area.page().waitForTimeout(150);
}

const saved = async (page: Page, id: string) => (await getSessionState(page))?.answers?.[id]?.value;

async function expectSaved(page: Page, id: string, value: string) {
  await expect.poll(() => saved(page, id), { timeout: 10_000 }).toBe(value);
}

/** Types ½ into the first area. */
async function answerFirst(page: Page, areas: Locator) {
  await focusArea(areas.nth(0));
  await page.keyboard.type('1/2');
  await expectSaved(page, 'r0', '\\frac{1}{2}');
}

async function pasteIntoSecond(page: Page, areas: Locator) {
  await focusArea(areas.nth(1));
  await page.keyboard.press('ControlOrMeta+V');
}

/**
 * The colour evaluate frames each answer box with, as [red, green, blue]: the correct colour is a
 * green, the incorrect one an amber.
 */
async function answerBoxColors(page: Page): Promise<number[][]> {
  const boxes = mountedElement(page).locator('.ML__box');

  await expect(boxes).toHaveCount(2);

  return boxes.evaluateAll((nodes) =>
    nodes.map((node) =>
      (getComputedStyle(node).borderTopColor.match(/\d+/g) ?? []).slice(0, 3).map(Number)
    )
  );
}

test.describe('math-templated copy and paste between response areas', () => {
  test('Cmd+A, copy and paste saves the answer in the other area, and both score as correct', async ({
    page,
  }) => {
    const areas = await openItem(page);

    await answerFirst(page, areas);
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('ControlOrMeta+C');
    await pasteIntoSecond(page, areas);
    await expectSaved(page, 'r1', '\\frac{1}{2}');

    await switchToEvaluate(page);
    await waitForElementReady(page);
    await expect
      .poll(async () => (await answerBoxColors(page)).every(([red, green]) => green > red))
      .toBe(true);
  });

  test('a copy with nothing selected pastes as the answer', async ({ page }) => {
    const areas = await openItem(page);

    await answerFirst(page, areas);
    await page.keyboard.press('ControlOrMeta+C');
    await pasteIntoSecond(page, areas);
    await expectSaved(page, 'r1', '\\frac{1}{2}');
  });

  test('a response area copied as text through another app pastes as the answer', async ({
    page,
  }) => {
    const areas = await openItem(page);

    await page.evaluate(() =>
      navigator.clipboard.writeText('\\MathQuillMathField[r0]{\\frac{1}{2}}')
    );
    await pasteIntoSecond(page, areas);
    await expectSaved(page, 'r1', '\\frac{1}{2}');
  });

  test('Cmd+A selects the answer, so Backspace clears it', async ({ page }) => {
    const areas = await openItem(page);

    await answerFirst(page, areas);
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Backspace');
    await expectSaved(page, 'r0', '');
  });
});

/**
 * math-inline's Advanced Multi renders its response boxes in one field with the same answer-block
 * code, so a copy out of one box and a paste into the next behave the same way.
 */
test.describe('math-inline copy and paste between response boxes', () => {
  async function openInline(page: Page, expression: string) {
    await page.goto('/math-inline/source?mode=gather&role=student');
    await updateModelInSource(page, {
      id: '1',
      element: 'math-inline',
      equationEditor: 3,
      responseType: 'Advanced Multi',
      expression,
      responses: [
        { id: '1', answer: '\\frac{1}{2}+\\frac{1}{2}', validation: 'symbolic', alternates: {} },
      ],
    });
    await switchTab(page, 'deliver');
    await waitForElementReady(page);

    const field = mountedElement(page).locator('math-field').first();

    await focusArea(field);

    return field;
  }

  /**
   * Puts the caret at the start of box `index` directly: which key moves between boxes is not
   * under test.
   */
  async function caretToBox(field: Locator, index: number) {
    await field.evaluate((el: any, index) => {
      const [start] = el.getPromptRange(el.getPrompts()[index]);

      el.selection = { ranges: [[start, start]] };
    }, index);
  }

  const completeAnswer = async (page: Page) => (await getSessionState(page))?.completeAnswer;

  async function expectCompleteAnswer(page: Page, value: string) {
    await expect.poll(() => completeAnswer(page), { timeout: 10_000 }).toBe(value);
  }

  test('Cmd+A, copy and paste into the next box saves the answer there', async ({ page }) => {
    const field = await openInline(page, '{{response}}+{{response}}');

    await page.keyboard.type('1/2');
    await expectCompleteAnswer(page, '\\frac{1}{2}+');
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('ControlOrMeta+C');
    await caretToBox(field, 1);
    await page.keyboard.press('ControlOrMeta+V');

    await expectCompleteAnswer(page, '\\frac{1}{2}+\\frac{1}{2}');
  });

  // With nothing selected, MathLive copies the whole field: the item's text and every box. The
  // paste saved `x=\frac{1}{2}+` in the second box.
  for (const { name, expression, typed, pasted } of [
    {
      name: 'two boxes',
      expression: 'x={{response}}+{{response}}',
      typed: 'x=\\frac{1}{2}+',
      pasted: 'x=\\frac{1}{2}+\\frac{1}{2}',
    },
    {
      name: 'text after the last box',
      expression: 'x={{response}}+{{response}}=1',
      typed: 'x=\\frac{1}{2}+=1',
      pasted: 'x=\\frac{1}{2}+\\frac{1}{2}=1',
    },
  ]) {
    test(`a copy with nothing selected pastes only that box's answer into the next box, ${name}`, async ({
      page,
    }) => {
      const field = await openInline(page, expression);

      await caretToBox(field, 0);
      await page.keyboard.type('1/2');
      await expectCompleteAnswer(page, typed);
      await page.keyboard.press('ControlOrMeta+C');
      await caretToBox(field, 1);
      await page.keyboard.press('ControlOrMeta+V');

      await expectCompleteAnswer(page, pasted);
      await expect.poll(() => field.evaluate((el: any) => el.getPrompts().length)).toBe(2);
    });
  }

  test("a copy with nothing selected in the middle box pastes only that box's answer, three boxes", async ({
    page,
  }) => {
    const field = await openInline(page, '{{response}}+{{response}}+{{response}}');

    await caretToBox(field, 1);
    await page.keyboard.type('1/2');
    await expectCompleteAnswer(page, '+\\frac{1}{2}+');
    await page.keyboard.press('ControlOrMeta+C');
    await caretToBox(field, 2);
    await page.keyboard.press('ControlOrMeta+V');
    await caretToBox(field, 0);
    await page.keyboard.press('ControlOrMeta+V');

    await expectCompleteAnswer(page, '\\frac{1}{2}+\\frac{1}{2}+\\frac{1}{2}');
    await expect.poll(() => field.evaluate((el: any) => el.getPrompts().length)).toBe(3);
  });

  // As a copy out of an earlier version put it: which box was copied is not known.
  test('a whole field on the clipboard pastes nothing into a box', async ({ page }) => {
    const field = await openInline(page, 'x={{response}}+{{response}}');

    await caretToBox(field, 0);
    await page.keyboard.type('1/2');
    await expectCompleteAnswer(page, 'x=\\frac{1}{2}+');
    await page.evaluate(() =>
      navigator.clipboard.writeText(
        'x=\\MathQuillMathField[r1]{\\frac{1}{2}}+\\MathQuillMathField[r2]{}'
      )
    );
    await caretToBox(field, 1);
    await page.keyboard.press('ControlOrMeta+V');
    // Typed after the paste, so the box is read once the paste is in.
    await page.keyboard.type('3');

    await expectCompleteAnswer(page, 'x=\\frac{1}{2}+3');
    await expect.poll(() => field.evaluate((el: any) => el.getPrompts().length)).toBe(2);
  });
});
