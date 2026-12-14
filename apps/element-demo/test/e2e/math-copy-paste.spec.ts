import { expect, type Locator, type Page, test } from '@playwright/test';
import {
  mountedElement,
  switchTab,
  updateModelInSource,
  waitForElementReady,
  waitForMathRendering,
} from './test-helpers';

/**
 * Math copied out of the equation editor holds its LaTeX alone, as the MathQuill editor copied it,
 * and a rich-text field takes it in as math (PIE-1815). MathLive's own copy wraps the LaTeX in
 * `$$ … $$`, and a paste into Prompt or Teacher Instructions went in as that text, which only the
 * student view showed as math.
 */

const MODEL = {
  id: '1',
  element: 'math-inline',
  equationEditor: 8,
  prompt: '<p>Prompt</p>',
  promptEnabled: true,
  teacherInstructions: '<p>Instructions</p>',
  teacherInstructionsEnabled: true,
  expression: '{{response}}',
  responseType: 'Advanced Multi',
  responses: [{ allowSpaces: true, answer: '<', id: '1', validation: 'literal', alternates: {} }],
};

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

/** The author view's rich-text field that shows `text`. */
const richText = (page: Page, text: string) =>
  mountedElement(page, 'author').locator('[contenteditable="true"]', { hasText: text }).first();

const toolbar = (page: Page) => page.locator('[data-toolbar-for]');

async function caretAtEnd(field: Locator) {
  await field.click();
  await field.evaluate((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    range.collapse(false);
    window.getSelection()?.removeAllRanges();
    window.getSelection()?.addRange(range);
  });
}

/**
 * Clicks into a math field, then pauses: MathLive focuses its keyboard sink again 60ms after the
 * field takes focus, and a shortcut pressed before that does not reach the field.
 */
async function focusMathField(mathField: Locator) {
  await mathField.click();
  await expect(mathField).toBeFocused();
  await mathField.page().waitForTimeout(150);
}

/** Opens the equation editor at the end of a rich-text field, with its Grade 8 - HS keypad. */
async function openEquationEditor(page: Page, field: Locator): Promise<Locator> {
  await caretAtEnd(field);
  // Every rich-text field has its own toolbar; the one around `field` inserts into it.
  await field
    .locator('xpath=ancestor::*[.//button[@aria-label="Insert math"]][1]')
    .locator('button[aria-label="Insert math"]')
    .click();
  const mathField = toolbar(page).locator('math-field');
  await expect(mathField).toBeFocused();

  const keypadSelect = toolbar(page).locator('#equation-editor-select');
  if (await keypadSelect.count()) {
    await keypadSelect.click();
    await page.locator('li[data-value="8"]').click();
  }
  // The select keeps the focus it took.
  await focusMathField(mathField);
  return mathField;
}

const press = (page: Page, name: string) =>
  toolbar(page).getByRole('button', { name, exact: true }).first().click();

/**
 * Enters `<`, `>` and `=` with the keypad in the equation editor of `field`, as Sidhant did on
 * PIE-1789, copies them with the keyboard and closes the editor. Returns the copy's text.
 */
async function copyKeypadMath(page: Page, field: Locator): Promise<string> {
  const mathField = await openEquationEditor(page, field);
  for (const key of ['Less than', 'Greater than', '=']) {
    await press(page, key);
  }
  await expect.poll(() => mathField.evaluate((el: any) => el.value)).toBe('<>=');

  await focusMathField(mathField);
  // MathLive's own command: its select-all shortcut follows the platform the user agent names,
  // which in the Desktop Chrome profile is Windows whatever the host is.
  await mathField.evaluate((el: any) => el.executeCommand('selectAll'));
  await expect
    .poll(() => mathField.evaluate((el: any) => el.getValue(el.selection, 'latex')))
    .toBe('<>=');
  await page.keyboard.press('ControlOrMeta+C');
  const copied = await page.evaluate(() => navigator.clipboard.readText());

  await toolbar(page).getByRole('button', { name: 'Done' }).click();
  await expect(toolbar(page)).toHaveCount(0);
  return copied;
}

/** Records the models the author view commits, to read one by its field. */
async function recordCommittedModels(page: Page) {
  await page.evaluate(() => {
    document.querySelector('pie-element-player')?.addEventListener('model-changed', (event) => {
      (window as any).__committedModel = (event as CustomEvent).detail;
    });
  });
}

/** The committed model's `key` field: the LaTeX of each of its math spans, and its text. */
const committed = (page: Page, key: string) =>
  page.evaluate((key) => {
    const markup = String((window as any).__committedModel?.[key] ?? '');
    const doc = new DOMParser().parseFromString(markup, 'text/html');
    return {
      math: Array.from(doc.querySelectorAll('span[data-latex]'), (span) =>
        span.getAttribute('data-raw')
      ),
      text: doc.body.textContent ?? '',
    };
  }, key);

/** The prompt, once committed, holds one math span of `<>=` and no `$$`. */
const expectPromptMath = (page: Page) =>
  expect
    .poll(() => committed(page, 'prompt'))
    .toEqual({ math: ['<>='], text: expect.not.stringContaining('$$') });

test.describe('math copied from the equation editor', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/math-inline/source');
    await updateModelInSource(page, MODEL);
    await switchTab(page, 'author');
    await waitForElementReady(page, 'author');
    await expect(richText(page, 'Instructions')).toBeVisible();
    await recordCommittedModels(page);
  });

  test('copies the LaTeX alone, as the MathQuill editor did', async ({ page }) => {
    expect(await copyKeypadMath(page, richText(page, 'Instructions'))).toBe('<>=');
  });

  test('pastes into another rich-text field as math, which the student view renders', async ({
    page,
  }) => {
    await copyKeypadMath(page, richText(page, 'Instructions'));

    const prompt = richText(page, 'Prompt');
    await caretAtEnd(prompt);
    await page.keyboard.press('ControlOrMeta+V');
    await prompt.blur();

    await expectPromptMath(page);

    await switchTab(page, 'deliver');
    await waitForElementReady(page);
    await waitForMathRendering(page);
    const delivered = mountedElement(page);
    await expect(delivered.locator('span[data-latex] mjx-container')).toHaveCount(1);
    await expect(delivered).not.toContainText('$$');
  });

  test('pastes into another math field as math', async ({ page }) => {
    await copyKeypadMath(page, richText(page, 'Instructions'));

    const mathField = await openEquationEditor(page, richText(page, 'Prompt'));
    await page.keyboard.press('ControlOrMeta+V');
    await expect.poll(() => mathField.evaluate((el: any) => el.value)).toBe('<>=');
    await toolbar(page).getByRole('button', { name: 'Done' }).click();
    await richText(page, 'Prompt').blur();

    await expectPromptMath(page);
  });
});
