import { test, expect, type Page } from '@playwright/test';
import { deliveryContainer, getSessionState, openDeliverRoute } from './test-helpers';

/**
 * categorize's screen reader announcements, driven by real key presses on two demos: `screen-reader-list`
 * (2 categories holding up to 2 choices each, 6 choices that cannot be reused) and `screen-reader-matrix`
 * (6 categories in a 2 by 3 matrix holding 1 choice each). This checks that the page puts the spec's text
 * in the focused element's name, in a live region or where a screen reader reading down the page meets it;
 * it cannot prove what a screen reader speaks, so docs/screen-reader-test-cases.md still lists the manual
 * checks.
 */

const YES = 'Structure of Say Yes to Solar Energy';
const PROBLEM = 'identifies a problem and suggests a solution';
const ARGUMENTS = 'gives main arguments supported by details';

type Said = { drag: string[]; element: string[] };

/**
 * Records every message the two live regions say: @pie-lib/drag's announcer, which the element leaves silent
 * as two regions compete in JAWS, and the element's own, which carries everything announced while selecting
 * and placing. Both empty themselves 100 ms after a message (PIE-1547), so a message is caught as it lands
 * rather than read from the region later. Call before the page loads.
 */
const recordMessages = (page: Page) =>
  page.addInitScript(() => {
    const said: Said = { drag: [], element: [] };
    (window as unknown as { __said: Said }).__said = said;
    const last = new WeakMap<Element, string>();
    new MutationObserver(() => {
      for (const region of document.querySelectorAll('[id$="-announcer"][aria-live]')) {
        const text = (region.textContent ?? '').trim();
        if (text && text !== last.get(region)) {
          said[region.id.startsWith('drag-instructions') ? 'drag' : 'element'].push(text);
        }
        last.set(region, text);
      }
    }).observe(document, { subtree: true, childList: true, characterData: true });
  });

const messages = (page: Page): Promise<Said> =>
  page.evaluate(() => (window as unknown as { __said?: Said }).__said ?? { drag: [], element: [] });

/** Every message the drag announcer has said. */
const dragMessages = async (page: Page) => (await messages(page)).drag;

/** The last message the element's own live region said. */
const lastSaid = async (page: Page) => (await messages(page)).element.at(-1) ?? '';

/** Waits until the element's last message is `expected`. */
const expectSaid = (page: Page, expected: string | RegExp) =>
  typeof expected === 'string'
    ? expect.poll(() => lastSaid(page)).toBe(expected)
    : expect.poll(() => lastSaid(page)).toMatch(expected);

/** What the element's own live region holds now. */
const resultRegion = (page: Page) =>
  deliveryContainer(page).locator('[id^="categorize-"][id$="-announcer"]');

const placed = async (page: Page): Promise<Record<string, string[]>> =>
  Object.fromEntries(
    ((await getSessionState(page))?.answers ?? [])
      .filter((a: { choices: string[] }) => a.choices.length > 0)
      .map((a: { category: string; choices: string[] }) => [a.category, a.choices])
  );

/** The keyboard sensor listens for keys from the task after a pick-up, so each key waits a moment. */
async function pressInTurn(page: Page, keys: string[]) {
  for (const key of keys) {
    await page.keyboard.press(key);
    await page.waitForTimeout(250);
  }
}

/** The choice named `text`, in the pool or in a category. */
const choice = (page: Page, text: string) =>
  deliveryContainer(page)
    .getByRole('button', {
      name: new RegExp(`^(.*\\. )?Answer choice: ${text}( in category .*)?$`),
    })
    .first();

/** What the learner hears for the focused element: its name. */
const focusedName = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    return el?.getAttribute('aria-label') ?? el?.textContent ?? '';
  });

const introParagraphs = (page: Page) =>
  deliveryContainer(page).locator('[data-categorize-intro]').allTextContents();

/**
 * What a screen reader reading down the item meets from the intro on, in order, much as browse mode reads
 * it: text, each choice by its name, nothing hidden from it and nothing in a live region.
 */
const readingOrder = (page: Page) =>
  deliveryContainer(page).evaluate((root) => {
    const read: string[] = [];
    const walk = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = (node.textContent ?? '').replace(/\s+/g, ' ').trim();
        if (text) read.push(text);
        return;
      }
      if (!(node instanceof HTMLElement)) return;
      const style = getComputedStyle(node);
      if (
        node.getAttribute('aria-hidden') === 'true' ||
        node.hasAttribute('aria-live') ||
        style.display === 'none' ||
        style.visibility === 'hidden'
      ) {
        return;
      }
      if (node.hasAttribute('data-dnd-draggable')) {
        read.push(node.getAttribute('aria-label') ?? (node.textContent ?? '').trim());
        return;
      }
      node.childNodes.forEach(walk);
    };
    walk(root);
    const intro = root.querySelector('[data-categorize-intro]')?.textContent?.trim() ?? '';
    return read.slice(Math.max(read.indexOf(intro), 0));
  });

/** The name of each target the focused element sits in, which a screen reader says as focus enters it. */
const enclosingNames = (page: Page) =>
  page.evaluate(() => {
    const names: string[] = [];
    for (let el = document.activeElement?.parentElement; el; el = el.parentElement) {
      if (el.getAttribute('role') === 'group') {
        names.push(el.getAttribute('aria-label') ?? el.getAttribute('aria-labelledby') ?? '');
      }
    }
    return names.filter(Boolean);
  });

test.describe('categorize: screen reader announcements, categories in a list', () => {
  test.beforeEach(async ({ page }) => {
    await recordMessages(page);
    await openDeliverRoute(page, 'categorize', 'screen-reader-list');
    await expect(
      deliveryContainer(page)
        .getByRole('button', { name: /^Answer choice: / })
        .first()
    ).toBeVisible();
  });

  // Rows 1 and 2 follow the prompt. Rows 3 and 4 are said where each box is, around the choices it holds,
  // and each label once: the pool shows above the categories here, so it is read first.
  test('rows 1 to 4: the intro after the prompt, then each box where it is', async ({ page }) => {
    expect(await introParagraphs(page)).toEqual([
      'The question has 2 categories, which can each hold up to 2 answer choices. There are 6 answer choices, which cannot be reused.',
      'Use TAB to move between answer choices and categories, ENTER to select/drop, and ESC to cancel.',
    ]);

    const read = await readingOrder(page);
    expect(read.slice(2)).toEqual([
      '6 available answer choices.',
      `Answer choice: ${PROBLEM}`,
      `Answer choice: ${ARGUMENTS}`,
      'Answer choice: lists specifics between an introduction and conclusion',
      'Answer choice: explains ideas with comparisons and contrasts',
      'Answer choice: highlights key points by grouping them together',
      'Answer choice: tells about events in time order',
      'End of available answer choices. Use TAB to move to an answer choice.',
      `Category 1 ${YES} contains 0 answer choices.`,
      'Category 2 Structure of Say No to Solar Energy contains 0 answer choices.',
    ]);
  });

  // A screen reader says the name of a group as focus enters it; the choice's own name says where it is.
  test('rows 5, 6, 12 and 14: focus reaches a choice through no named box', async ({ page }) => {
    await choice(page, PROBLEM).focus();
    expect(await enclosingNames(page)).toEqual([]);

    await pressInTurn(page, ['Enter', 'Tab', 'Enter']);
    await expect.poll(() => focusedName(page)).toMatch(/^Placed answer choice /);
    expect(await enclosingNames(page)).toEqual([]);

    await page.keyboard.press('Shift+Tab');
    await choice(page, PROBLEM).focus();
    expect(await enclosingNames(page)).toEqual([]);
  });

  test('rows 5 and 7: a choice is named, and Enter selects it', async ({ page }) => {
    const tile = choice(page, PROBLEM);

    await tile.focus();
    await expect(tile).toHaveAttribute('aria-label', `Answer choice: ${PROBLEM}`);
    const describedBy = await tile.getAttribute('aria-describedby');
    await expect(page.locator(`[id="${describedBy}"]`)).toHaveText('Press ENTER to select.');

    await page.keyboard.press('Enter');
    await expectSaid(page, `Selected answer choice ${PROBLEM}. Use TAB to move to a drop area.`);
    expect(await dragMessages(page)).toEqual([]);
  });

  test('rows 9 and 11: categories and the pool are read while a choice is carried', async ({
    page,
  }) => {
    await choice(page, PROBLEM).focus();
    await pressInTurn(page, ['Enter', 'Tab']);
    await expectSaid(
      page,
      /^Selected drop area for category .+\. Press ENTER to move selected answer choice identifies a problem and suggests a solution here or TAB to move to a different drop area\.$/
    );

    for (let i = 0; i < 2; i += 1) {
      await pressInTurn(page, ['Tab']);
    }
    await expectSaid(
      page,
      `Press ENTER to leave selected answer choice ${PROBLEM} unplaced or TAB to move to a category drop area.`
    );
  });

  test('rows 8 and 15: Esc ends the selection', async ({ page }) => {
    await choice(page, PROBLEM).focus();
    await pressInTurn(page, ['Enter', 'Escape']);
    await expectSaid(
      page,
      `Answer choice ${PROBLEM} is no longer selected. Use TAB to move to an answer choice.`
    );
    expect(await placed(page)).toEqual({});
  });

  test('rows 12, 6, 13, 10 and 14: place, name, move and remove', async ({ page }) => {
    // Row 12
    await choice(page, PROBLEM).focus();
    await pressInTurn(page, ['Enter', 'Tab', 'Enter']);
    await expect.poll(async () => Object.keys(await placed(page)).length).toBe(1);
    await expect
      .poll(async () => (await lastSaid(page)) + '|' + (await focusedName(page)), {
        timeout: 3000,
      })
      .toMatch(
        /Placed answer choice identifies a problem and suggests a solution in drop area for category .+\./
      );
    const first = Object.keys(await placed(page))[0];

    // Row 6: the result stays in the landed tile's name until focus leaves it, so move away and back.
    await page.keyboard.press('Shift+Tab');
    const tile = choice(page, PROBLEM);
    await tile.focus();
    await expect(tile).toHaveAttribute(
      'aria-label',
      new RegExp(`^Answer choice: ${PROBLEM} in category .+$`)
    );

    // Row 13
    await pressInTurn(page, ['Enter', 'Tab', 'Enter']);
    await expect.poll(async () => Object.keys(await placed(page))[0]).not.toBe(first);
    await expect
      .poll(async () => (await lastSaid(page)) + '|' + (await focusedName(page)), {
        timeout: 3000,
      })
      .toMatch(
        /Moved answer choice identifies a problem and suggests a solution from drop area for category .+ to drop area for category .+\./
      );

    // Rows 10 and 14
    await choice(page, PROBLEM).focus();
    await pressInTurn(page, ['Enter']);
    for (let i = 0; i < 3; i += 1) {
      await pressInTurn(page, ['Tab']);
      if ((await lastSaid(page)).startsWith('Press ENTER to remove')) break;
    }
    await expectSaid(
      page,
      /^Press ENTER to remove selected answer choice identifies a problem and suggests a solution from drop area for category .+ or TAB to move to a category drop area\.$/
    );
    await pressInTurn(page, ['Enter']);
    await expect.poll(async () => await placed(page)).toEqual({});
    await expect
      .poll(async () => (await lastSaid(page)) + '|' + (await focusedName(page)), {
        timeout: 3000,
      })
      .toMatch(
        /Removed answer choice identifies a problem and suggests a solution from drop area for category .+\./
      );
  });

  test('rows 3 and 4: each box says what it holds now, around its choices', async ({ page }) => {
    await choice(page, PROBLEM).focus();
    await pressInTurn(page, ['Enter', 'Tab', 'Enter']);
    await choice(page, ARGUMENTS).focus();
    await pressInTurn(page, ['Enter', 'Tab', 'Enter']);
    await expect.poll(async () => (await placed(page))['0']?.length).toBe(2);
    // Off the tile that landed, which carries the drop's result in its name until focus leaves it.
    await page.keyboard.press('Shift+Tab');

    await expect
      .poll(async () => (await readingOrder(page)).slice(2), { timeout: 3000 })
      .toEqual([
        '4 available answer choices.',
        'Answer choice: lists specifics between an introduction and conclusion',
        'Answer choice: explains ideas with comparisons and contrasts',
        'Answer choice: highlights key points by grouping them together',
        'Answer choice: tells about events in time order',
        'End of available answer choices. Use TAB to move to an answer choice.',
        `Category 1 ${YES} contains 2 answer choices.`,
        `Answer choice: ${PROBLEM} in category ${YES}`,
        `Answer choice: ${ARGUMENTS} in category ${YES}`,
        'End of answer choices.',
        'Category 2 Structure of Say No to Solar Energy contains 0 answer choices.',
      ]);
  });

  // A message stays in the reading order only until it is said: reading on later past the end of the
  // choices met the last result again.
  // A placement's result is read in the name of the tile that lands, which keeps it only while it has focus.
  test('a result is not left behind in the reading order', async ({ page }) => {
    await choice(page, PROBLEM).click();
    await pressInTurn(page, ['Tab', 'Enter']);
    await expect
      .poll(() => focusedName(page))
      .toMatch(new RegExp(`^Placed answer choice ${PROBLEM} in drop area for category ${YES}\\. `));
    await expect(resultRegion(page)).toHaveText('');
    await page.keyboard.press('Tab');
    await expect
      .poll(async () => (await readingOrder(page)).join(' '))
      .not.toContain('Placed answer choice');
  });

  // NVDA and JAWS turn ENTER into a click in browse mode, so the choice is selected by click and focus
  // then moves onto the categories and the pool for real: their names carry rows 9 to 11.
  test('rows 7, 9, 11, 8 and 12 on the click path a screen reader takes in browse mode', async ({
    page,
  }) => {
    await choice(page, PROBLEM).click();
    await expectSaid(page, `Selected answer choice ${PROBLEM}. Use TAB to move to a drop area.`);

    // Row 9: the pool sits above, so the first category is the next tab stop.
    await page.keyboard.press('Tab');
    await expect
      .poll(() => focusedName(page))
      .toBe(
        `Selected drop area for category ${YES}. Press ENTER to move selected answer choice ${PROBLEM} here or TAB to move to a different drop area.`
      );

    // Row 11: back to the pool, which the choice has not left.
    await page.keyboard.press('Shift+Tab');
    await expect
      .poll(() => focusedName(page))
      .toBe(
        `Press ENTER to leave selected answer choice ${PROBLEM} unplaced or TAB to move to a category drop area.`
      );

    // Row 8: ESC ends the selection, and the pool goes back to its own name.
    await page.keyboard.press('Escape');
    await expectSaid(
      page,
      `Answer choice ${PROBLEM} is no longer selected. Use TAB to move to an answer choice.`
    );
    await expect.poll(() => focusedName(page)).not.toContain('Press ENTER');
    expect(await placed(page)).toEqual({});

    // Row 12: select again, Tab to the first category and press ENTER there.
    await choice(page, PROBLEM).click();
    await pressInTurn(page, ['Tab', 'Enter']);
    await expect.poll(async () => Object.keys(await placed(page)).length).toBe(1);
    // Focus goes to the tile that landed, whose name says the result: left on the category, which is no
    // longer a tab stop, it was read as an unnamed "group" (PIE-1792).
    await expect
      .poll(() => focusedName(page))
      .toBe(
        `Placed answer choice ${PROBLEM} in drop area for category ${YES}. Answer choice: ${PROBLEM} in category ${YES}`
      );
  });

  test('the mouse path never speaks the keyboard instructions', async ({ page }) => {
    await choice(page, PROBLEM).click();
    await expectSaid(page, /^Selected answer choice /);
    expect((await messages(page)).element.join(' ')).not.toContain(
      'Press ENTER to move selected answer choice'
    );
    expect(await dragMessages(page)).toEqual([]);
  });
});

test.describe('categorize: screen reader announcements, categories in a matrix', () => {
  test.beforeEach(async ({ page }) => {
    await recordMessages(page);
    await openDeliverRoute(page, 'categorize', 'screen-reader-matrix');
    await expect(
      deliveryContainer(page)
        .getByRole('button', { name: /^Answer choice: / })
        .first()
    ).toBeVisible();
  });

  test('rows 1 and 3: the matrix and its labels, then each cell where it is', async ({ page }) => {
    expect(await introParagraphs(page)).toEqual([
      'The question has 6 categories, arranged in a 2 by 3 matrix. Each category can hold 1 answer choice.',
      'The column labels are: Column 1: Volume Column 2: Pitch',
      'The row labels are: Row 1: Range Row 2: Unit of Measure Row 3: What is Measured',
      'There are 6 answer choices, which cannot be reused.',
      'Use TAB to move between answer choices and categories, ENTER to select/drop, and ESC to cancel.',
    ]);

    // Each cell names its row and column, so the visible labels are not read again.
    const read = await readingOrder(page);
    expect(
      read.slice(
        read.indexOf('End of available answer choices. Use TAB to move to an answer choice.') + 1
      )
    ).toEqual([
      'The category in row Range and column Volume is empty.',
      'The category in row Range and column Pitch is empty.',
      'The category in row Unit of Measure and column Volume is empty.',
      'The category in row Unit of Measure and column Pitch is empty.',
      'The category in row What is Measured and column Volume is empty.',
      'The category in row What is Measured and column Pitch is empty.',
    ]);
  });

  test('rows 6, 9, 12 and 3: a choice is placed in a cell and the cell reads it', async ({
    page,
  }) => {
    await choice(page, 'soft to loud').focus();
    await pressInTurn(page, ['Enter', 'Tab']);
    await expectSaid(
      page,
      'Selected drop area for category in row Range and column Volume. Press ENTER to move selected answer choice soft to loud here or TAB to move to a different drop area.'
    );
    await pressInTurn(page, ['Enter']);
    await expect
      .poll(async () => (await lastSaid(page)) + '|' + (await focusedName(page)), {
        timeout: 3000,
      })
      .toMatch(
        /Placed answer choice soft to loud in drop area for category in row Range and column Volume\./
      );
    await expect
      .poll(async () => await readingOrder(page))
      .toContain(
        'The category in row Range and column Volume contains answer choice soft to loud.'
      );
    // Row 6, once focus has left the tile that carried the result.
    await page.keyboard.press('Shift+Tab');
    await expect(choice(page, 'soft to loud')).toHaveAttribute(
      'aria-label',
      'Answer choice: soft to loud in category in row Range and column Volume'
    );
  });

  test('row 12: a cell that holds a choice gives it up for the next one', async ({ page }) => {
    await choice(page, 'soft to loud').focus();
    await pressInTurn(page, ['Enter', 'Tab', 'Enter']);
    await choice(page, 'low to high').focus();
    await pressInTurn(page, ['Enter', 'Tab', 'Enter']);
    await expect
      .poll(async () => (await lastSaid(page)) + '|' + (await focusedName(page)), {
        timeout: 3000,
      })
      .toMatch(
        /Placed answer choice low to high in drop area for category in row Range and column Volume\. To make room for it, answer choice soft to loud was removed\./
      );
  });

  // The choice a one-choice cell holds is the one dropped, so the cell has nothing to give up for it.
  test('row 15: a choice dropped back on its own cell stays there, and so does focus', async ({
    page,
  }) => {
    await choice(page, 'soft to loud').focus();
    await pressInTurn(page, ['Enter', 'Tab', 'Enter']);
    await expect.poll(async () => Object.keys(await placed(page)).length).toBe(1);
    const before = await placed(page);

    // The drag starts over the cell the choice sits in, so ENTER at once drops it there.
    await choice(page, 'soft to loud').focus();
    await pressInTurn(page, ['Enter', 'Enter']);
    await expectSaid(
      page,
      'Answer choice soft to loud is no longer selected. Use TAB to move to an answer choice.'
    );
    expect(await placed(page)).toEqual(before);
    await expect
      .poll(() => focusedName(page))
      .toBe('Answer choice: soft to loud in category in row Range and column Volume');
  });

  test('row 15 on the click path: a choice dropped back on its own cell stays there', async ({
    page,
  }) => {
    await choice(page, 'soft to loud').focus();
    await pressInTurn(page, ['Enter', 'Tab', 'Enter']);
    await expect.poll(async () => Object.keys(await placed(page)).length).toBe(1);
    const before = await placed(page);

    await choice(page, 'soft to loud').click();
    await expectSaid(page, 'Selected answer choice soft to loud. Use TAB to move to a drop area.');
    // The cell comes before the tile it holds in the tab order.
    await page.keyboard.press('Shift+Tab');
    await expect
      .poll(() => focusedName(page))
      .toBe(
        'Selected drop area for category in row Range and column Volume. Press ENTER to move selected answer choice soft to loud here or TAB to move to a different drop area.'
      );
    await page.keyboard.press('Enter');
    // Focus goes back to the tile, whose name says the selection ended: left on the cell, which is no longer
    // a tab stop, it was read as a "group" (PIE-1792).
    await expect
      .poll(() => focusedName(page))
      .toMatch(
        /^Answer choice soft to loud is no longer selected\. Use TAB to move to an answer choice\. /
      );
    expect(await placed(page)).toEqual(before);
  });
});

// A reusable choice stays in the pool when it is placed, so the tile the drag started from is still there.
// Focus must still go to the tile that landed, which carries the result in its name until focus leaves it.
test.describe('categorize: screen reader announcements, reusable choices', () => {
  test('row 12: focus goes to the tile that landed, and the result leaves its name with focus', async ({
    page,
  }) => {
    await recordMessages(page);
    await openDeliverRoute(page, 'categorize', 'calculus-concepts');
    const tile = deliveryContainer(page).locator('[role="button"][tabindex="0"]').first();
    await expect(tile).toBeVisible();

    await tile.focus();
    await pressInTurn(page, ['Enter', 'Tab', 'Enter']);
    await expect.poll(async () => Object.keys(await placed(page)).length).toBe(1);

    const landed = () =>
      page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        return {
          inCategory: !!el?.closest('[data-category-id]'),
          name: el?.getAttribute('aria-label') ?? '',
        };
      });

    await expect.poll(landed).toEqual({
      inCategory: true,
      name: expect.stringMatching(
        /^Placed answer choice .+ in drop area for category .+\. Answer choice: /
      ),
    });

    await page.keyboard.press('Shift+Tab');
    const placedTile = deliveryContainer(page)
      .locator('[data-category-id] [role="button"]')
      .first();
    await expect(placedTile).not.toHaveAttribute('aria-label', /^Placed/);
  });
});
