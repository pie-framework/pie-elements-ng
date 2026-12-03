import { expect, type Locator, type Page, test } from '@playwright/test';
import { expectShown, keypad, mathResponse } from './math-keypad-helpers';
import { mountedElement, waitForElementReady } from './test-helpers';

/**
 * Against real MathLive, Up and Down move the caret between the numerator and denominator of a
 * fraction typed in an answer block, as they did in MathQuill. MathLive refuses those moves in a
 * read-only field with answer blocks; `@pie-lib/math-input-mathlive` makes them (vertical-move.ts).
 */

/** Native focus, as Tab gives it, then a pause for MathLive's own focus 60ms on. */
async function focusAsTab(field: Locator) {
  await field.evaluate((el) => HTMLElement.prototype.focus.call(el));
  await field.page().waitForTimeout(150);
}

/** Opens the element in gather with its first answer block focused and empty. */
async function openField(page: Page, element: string): Promise<Locator> {
  await page.goto(`/${element}/deliver?mode=gather&role=student`);
  await waitForElementReady(page);
  const field = mathResponse(mountedElement(page));

  await focusAsTab(field);

  return field;
}

/** Opens the element in gather and types the fraction 12/34, leaving the caret after the 4. */
async function typeFraction(page: Page, element: string): Promise<Locator> {
  const field = await openField(page, element);

  await page.keyboard.type('12/34');
  await expectShown(field, '\\frac{12}{34}');

  return field;
}

/** Whether a key of the keypad has focus. */
const keypadHasFocus = (page: Page) =>
  page.evaluate(() => !!document.activeElement?.closest('[data-keypad]'));

for (const element of ['math-inline', 'math-templated']) {
  test(`${element}: ArrowUp and ArrowDown move between the numerator and the denominator`, async ({
    page,
  }) => {
    const field = await typeFraction(page, element);

    await page.keyboard.press('ArrowUp');
    await page.keyboard.type('5');
    await expectShown(field, '\\frac{125}{34}');
    await expect(field).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await page.keyboard.type('6');
    await expectShown(field, '\\frac{125}{346}');
    await expect(field).toBeFocused();
  });

  // MathLive selects an empty slot, so the caret on it is a one-atom selection.
  test(`${element}: ArrowUp from the empty denominator that typing 12/ leaves moves to the numerator`, async ({
    page,
  }) => {
    const field = await openField(page, element);

    await page.keyboard.type('12/');
    await expectShown(field, '\\frac{12}{\\placeholder{}}');

    await page.keyboard.press('ArrowUp');
    await page.keyboard.type('5');
    await expectShown(field, '\\frac{512}{\\placeholder{}}');
    await expect(field).toBeFocused();
  });

  test(`${element}: ArrowDown and ArrowUp move between the empty slots of a fraction`, async ({
    page,
  }) => {
    const field = await openField(page, element);

    await page.keyboard.type('/');
    await expectShown(field, '\\frac{\\placeholder{}}{\\placeholder{}}');

    await page.keyboard.press('ArrowDown');
    await page.keyboard.type('3');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.type('4');
    await expectShown(field, '\\frac43');
    await expect(field).toBeFocused();
  });
}

test('math-inline: ArrowDown from the empty numerator the keypad fraction key leaves moves to the denominator', async ({
  page,
}) => {
  const field = await openField(page, 'math-inline');

  await keypad(page).getByRole('button', { name: 'x over blank fraction', exact: true }).click();
  await expectShown(field, '\\frac{\\placeholder{}}{\\placeholder{}}');
  await expect(field).toBeFocused();

  await page.keyboard.press('ArrowDown');
  await page.keyboard.type('3');
  await expectShown(field, '\\frac{\\placeholder{}}{3}');
  await expect(field).toBeFocused();
});

// MathLive's own move walks through a root to the bar around it. The demo keypad has no nth-root
// key, so the answer is set as that key would leave it.
test('math-inline: ArrowDown from the radicand of a root in the numerator moves to the denominator', async ({
  page,
}) => {
  const field = await openField(page, 'math-inline');

  await field.evaluate((el: any) => {
    el.setPromptValue('r1', '\\frac{\\sqrt[3]{8}}{2}', {});
    // After the 8: see ROOT_OVER in math-input-mathlive's vertical-move.test.ts.
    el.position = el.getPromptRange('r1')[0] + 5;
  });
  await expectShown(field, '\\frac{\\sqrt[3]{8}}{2}');

  await page.keyboard.press('ArrowDown');
  await page.keyboard.type('5');
  await expectShown(field, '\\frac{\\sqrt[3]{8}}{25}');
  await expect(field).toBeFocused();
});

// The keypad instructions hold below the fraction: ArrowDown with nothing below the caret moves
// into the keypad.
test('math-inline: ArrowDown from the denominator moves into the keypad', async ({ page }) => {
  const field = await typeFraction(page, 'math-inline');

  await expect(keypad(page)).toHaveCount(1);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowDown');
  await expect(field).toBeFocused();

  await page.keyboard.press('ArrowDown');
  await expect(keypad(page).getByRole('button').first()).toBeFocused();
});

// MathLive reports Shift+ArrowDown with nothing below the caret as it does ArrowDown.
test('math-inline: Shift+ArrowDown from the denominator leaves focus in the field', async ({
  page,
}) => {
  const field = await typeFraction(page, 'math-inline');

  await page.keyboard.press('Shift+ArrowDown');
  await page.waitForTimeout(250);

  await expect(field).toBeFocused();
  expect(await keypadHasFocus(page)).toBe(false);
});
