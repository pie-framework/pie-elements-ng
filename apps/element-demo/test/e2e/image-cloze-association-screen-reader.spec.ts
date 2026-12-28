import { test, expect, type Page } from '@playwright/test';
import {
  deliveryContainer,
  getModelFromSource,
  getSessionState,
  openDeliverRoute,
  switchTab,
  updateModelInSource,
} from './test-helpers';

/**
 * image-cloze-association's screen reader announcements, driven by real key presses on the venn demo:
 * 3 drop areas holding up to 2 choices each, and 4 choices that cannot be reused. This checks that the
 * page puts the spec's text in the focused element's name or in a live region; it cannot prove what a
 * screen reader speaks, so docs/screen-reader-test-cases.md still lists the manual checks.
 */

const ANY_CHOICE = /^Answer choice: /;
const BOTH = 'both zebras and horses';
const HORSES = 'horses only';

/** The text of dnd-kit's own live region, which carries the keyboard drag as it unfolds. */
/**
 * Records every message @pie-lib/drag's announcer says. It carries the keyboard drag as it unfolds, and
 * empties itself 100 ms after each message (PIE-1547), so a message is caught as it lands rather than read
 * from the region later. Call before the page loads.
 */
const recordDragMessages = (page: Page) =>
  page.addInitScript(() => {
    const said: string[] = [];
    (window as unknown as { __dragSaid: string[] }).__dragSaid = said;
    const last = new WeakMap<Element, string>();
    new MutationObserver(() => {
      for (const region of document.querySelectorAll('[id$="-announcer"][aria-live]')) {
        const text = (region.textContent ?? '').trim();
        if (text && text !== last.get(region)) said.push(text);
        last.set(region, text);
      }
    }).observe(document, { subtree: true, childList: true, characterData: true });
  });

/** Every message the drag announcer has said, oldest first. */
const dragMessages = (page: Page): Promise<string[]> =>
  page.evaluate(() => (window as unknown as { __dragSaid?: string[] }).__dragSaid ?? []);

/** The last message the drag announcer said. */
const lastDragMessage = async (page: Page) => (await dragMessages(page)).at(-1) ?? '';

/** Waits until the drag announcer's last message is `expected`. */
const expectSaid = (page: Page, expected: string | RegExp) =>
  expect
    .poll(() => lastDragMessage(page))
    [typeof expected === 'string' ? 'toBe' : 'toMatch'](expected as never);

/** The element's own live region, which carries what a drop did. */
const resultRegion = (page: Page) => deliveryContainer(page).locator('[role="status"]').first();

const areasHolding = async (page: Page): Promise<number[]> =>
  ((await getSessionState(page))?.answers ?? []).map(
    (a: { containerIndex: number }) => a.containerIndex
  );

/** The keyboard sensor listens for keys from the task after a pick-up, so each key waits a moment. */
async function pressInTurn(page: Page, keys: string[]) {
  for (const key of keys) {
    await page.keyboard.press(key);
    await page.waitForTimeout(250);
  }
}

/**
 * The choice named `text`, in the pool or in a drop area. The drag preview is a disabled copy with the same
 * name that outlives the drop by its animation; focused, it would take the focus with it when it goes.
 */
const choice = (page: Page, text: string) =>
  deliveryContainer(page)
    .getByRole('button', {
      name: new RegExp(`^Answer choice: ${text}( in drop area .*)?$`),
      disabled: false,
    })
    .first();

/** What the learner hears for the focused element: its name, and the instruction read after it. */
const focusedName = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    return el?.getAttribute('aria-label') ?? el?.textContent ?? '';
  });

test.describe('image-cloze-association: screen reader announcements', () => {
  test.beforeEach(async ({ page }) => {
    await recordDragMessages(page);
    await openDeliverRoute(page, 'image-cloze-association', 'venn');
    await expect(
      deliveryContainer(page).getByRole('button', { name: ANY_CHOICE }).first()
    ).toBeVisible();
  });

  test('the intro reads rows 1 to 4 after the prompt', async ({ page }) => {
    const paragraphs = await deliveryContainer(page)
      .locator('div[style*="white-space: nowrap"]:not([role="status"])')
      .allTextContents();

    expect(paragraphs[0]).toMatch(
      /^The image shows .*\. It has 3 drop areas, which can each hold up to \d+ answer choices\. There are 4 answer choices, which cannot be reused\.$/
    );
    expect(paragraphs[1]).toBe(
      'Use TAB to move between answer choices and drop areas, ENTER to select/drop, and ESC to cancel.'
    );
    expect(paragraphs.slice(2, 5).every((p) => /^Drop area .+ is empty\.$/.test(p))).toBe(true);
    expect(paragraphs[5]).toMatch(
      /^4 available answer choices\. (Answer choice: .+ ){4}End of available answer choices\. Use TAB to move to an answer choice\.$/
    );
  });

  test('rows 5 and 7: a tile is named, and Enter selects it', async ({ page }) => {
    const grass = choice(page, 'grass');

    await grass.focus();
    await expect(grass).toHaveAttribute('aria-label', 'Answer choice: grass');
    // The instruction is read after the name, through aria-describedby.
    const describedBy = await grass.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    await expect(page.locator(`[id="${describedBy}"]`)).toHaveText('Press ENTER to select.');

    await page.keyboard.press('Enter');
    await expectSaid(page, 'Selected answer choice grass. Use TAB to move to a drop area.');
  });

  test('rows 9 and 11: the areas and the pool are read while a choice is carried', async ({
    page,
  }) => {
    await choice(page, 'grass').focus();
    await pressInTurn(page, ['Enter', 'Tab']);
    await expectSaid(
      page,
      /^Selected drop area .+\. Press ENTER to move selected answer choice grass here or TAB to move to a different drop area\.$/
    );

    // Tab on, past the areas, to the pool.
    for (let i = 0; i < 3; i += 1) {
      await pressInTurn(page, ['Tab']);
    }
    await expectSaid(
      page,
      'Press ENTER to leave selected answer choice grass unplaced or TAB to move to a drop area.'
    );
  });

  test('rows 8 and 15: Esc, and Enter on the pool, both end the selection', async ({ page }) => {
    await choice(page, 'stripes').focus();
    await pressInTurn(page, ['Enter', 'Escape']);
    await expectSaid(
      page,
      'Answer choice stripes is no longer selected. Use TAB to move to an answer choice.'
    );
    expect(await areasHolding(page)).toEqual([]);
  });

  test('row 15: a choice carried back to the pool keeps focus, and the live region ends the selection', async ({
    page,
  }) => {
    const stripes = choice(page, 'stripes');

    await stripes.focus();
    await pressInTurn(page, ['Enter']);
    // The carry starts over the pool, so Tab goes round the areas and back to it.
    for (let i = 0; i < 4; i += 1) {
      await pressInTurn(page, ['Tab']);
      const text = await lastDragMessage(page);
      if (text?.startsWith('Press ENTER to leave')) break;
    }
    await pressInTurn(page, ['Enter']);

    await expect(resultRegion(page)).toHaveText(
      'Answer choice stripes is no longer selected. Use TAB to move to an answer choice.'
    );
    await expect(stripes).toBeFocused();
    expect(await focusedName(page)).toBe('Answer choice: stripes');
    expect(await areasHolding(page)).toEqual([]);
  });

  test('rows 12, 6, 13, 10 and 14: place, focus, move and remove', async ({ page }) => {
    // Row 12: place grass in the first area Tab reaches.
    await choice(page, 'grass').focus();
    await pressInTurn(page, ['Enter', 'Tab', 'Enter']);
    await expect.poll(() => areasHolding(page)).toHaveLength(1);
    await expect(async () => {
      expect(await focusedName(page)).toMatch(/^Placed answer choice grass in .+ drop area\./);
    }).toPass({ timeout: 3000 });
    const first = (await areasHolding(page))[0];

    // Row 6: a placed tile is named with its area.
    const placedGrass = choice(page, 'grass');
    await placedGrass.focus();
    await expect(placedGrass).toHaveAttribute(
      'aria-label',
      /^Answer choice: grass in drop area .+$/
    );

    // Row 13: carried on to another area.
    await pressInTurn(page, ['Enter', 'Tab', 'Enter']);
    await expect.poll(async () => (await areasHolding(page))[0]).not.toBe(first);
    await expect(async () => {
      expect(await focusedName(page)).toMatch(
        /^Moved answer choice grass from .+ drop area to .+ drop area\./
      );
    }).toPass({ timeout: 3000 });

    // Row 10, then row 14: carried to the pool.
    await choice(page, 'grass').focus();
    await pressInTurn(page, ['Enter']);
    for (let i = 0; i < 3; i += 1) {
      await pressInTurn(page, ['Tab']);
      const text = await lastDragMessage(page);
      if (text?.startsWith('Press ENTER to remove')) break;
    }
    await expectSaid(
      page,
      /^Press ENTER to remove selected answer choice grass from .+ drop area or TAB to move to a drop area\.$/
    );
    await pressInTurn(page, ['Enter']);
    await expect.poll(() => areasHolding(page)).toEqual([]);
    await expect(async () => {
      expect(await focusedName(page)).toMatch(/^Removed answer choice grass from .+ drop area\./);
    }).toPass({ timeout: 3000 });
  });

  test('row 12: a full area refuses the drop, says why on screen and to a screen reader', async ({
    page,
  }) => {
    const sentence =
      /You’ve reached the limit of \d+ responses per area\. To add another response, one must first be removed\./;
    const root = deliveryContainer(page);

    // Fill one area with two choices by click, then carry a third to it by keyboard.
    for (const text of ['grass', 'wild']) {
      await choice(page, text).click();
      // Empty, the area is a button; once it holds a choice it is a group.
      await root
        .getByRole('button', { name: BOTH, exact: true })
        .or(root.getByRole('group', { name: BOTH, exact: true }))
        .click();
      await page.waitForTimeout(300);
    }
    await expect.poll(() => areasHolding(page)).toHaveLength(2);

    await choice(page, 'pets').click();
    await root.getByRole('group', { name: BOTH, exact: true }).click();

    await expect(resultRegion(page)).toHaveText(sentence);
    await expect(root.getByText(sentence).first()).toBeVisible();
    await expect(root.getByText('Full', { exact: true })).toHaveCount(0);
    expect(await areasHolding(page)).toHaveLength(2);
  });

  test('the mouse path never speaks the keyboard instructions', async ({ page }) => {
    const root = deliveryContainer(page);

    await choice(page, 'grass').click();
    await expect(resultRegion(page)).toContainText('Selected answer choice grass.');
    expect((await dragMessages(page)).join(' ')).not.toContain(
      'Press ENTER to move selected answer choice'
    );
    await expect(root.getByText(HORSES).first()).toBeVisible();
  });

  test('no announcement talks about progress or completeness', async ({ page }) => {
    await choice(page, 'grass').focus();
    await pressInTurn(page, ['Enter', 'Tab', 'Enter']);
    await page.waitForTimeout(1200);

    const heard = [
      await resultRegion(page).textContent(),
      await lastDragMessage(page),
      await focusedName(page),
    ];
    for (const text of heard) {
      expect(text ?? '').not.toMatch(
        /\d+ of \d+ (drop|response) areas|complete|incomplete|filled/i
      );
    }
  });
});

/**
 * The flamingos demo: one drop area holding up to 7 choices, and one choice that can be reused. A reusable
 * choice stays in the pool when it is placed, and each placement is a new copy, so a keyboard drop is read
 * wherever focus is after it rather than where the dragged tile went.
 */
test.describe('image-cloze-association: screen reader announcements for a reusable choice', () => {
  const AREA = 'box for flamingos';

  // Found by where it is, not by name: just after a drop its name also says what the drop did.
  const poolTile = (page: Page) =>
    deliveryContainer(page)
      .getByRole('group', { name: 'Choices list', exact: true })
      .getByRole('button')
      .first();

  const placedTile = (page: Page) =>
    deliveryContainer(page)
      .getByRole('button', { name: `Answer choice: flamingo in drop area ${AREA}`, exact: true })
      .first();

  test.beforeEach(async ({ page }) => {
    await recordDragMessages(page);
    await openDeliverRoute(page, 'image-cloze-association', 'flamingos');
    await expect(poolTile(page)).toBeVisible();
  });

  test('rows 1, 7, 9 and 11 with one drop area', async ({ page }) => {
    const paragraphs = await deliveryContainer(page)
      .locator('div[style*="white-space: nowrap"]:not([role="status"])')
      .allTextContents();
    expect(paragraphs[0]).toBe(
      'The image shows a beach. It has 1 drop area, which can hold up to 7 answer choices. There is 1 answer choice, which can be reused.'
    );

    await poolTile(page).focus();
    await pressInTurn(page, ['Enter']);
    await expectSaid(page, 'Selected answer choice flamingo. Use TAB to move to drop area.');
    await pressInTurn(page, ['Tab']);
    await expectSaid(
      page,
      `Selected drop area ${AREA}. Press ENTER to move selected answer choice flamingo here or ESC to cancel.`
    );
    await pressInTurn(page, ['Tab']);
    await expectSaid(
      page,
      'Press ENTER to leave selected answer choice flamingo unplaced or TAB to move to drop area.'
    );
  });

  test('row 12: the pool tile keeps focus, and the live region says each placement', async ({
    page,
  }) => {
    const pool = poolTile(page);

    await pool.focus();
    await pressInTurn(page, ['Enter', 'Tab', 'Enter']);
    await expect.poll(() => areasHolding(page)).toEqual([0]);
    await expect(resultRegion(page)).toHaveText(
      `Placed answer choice flamingo in ${AREA} drop area.`
    );
    await expect(pool).toBeFocused();
    expect(await focusedName(page)).toBe('Answer choice: flamingo');

    // Focus is still on the choice, so the next copy goes straight in, and is said as well.
    await pressInTurn(page, ['Enter', 'Tab', 'Enter']);
    await expect.poll(() => areasHolding(page)).toEqual([0, 0]);
    await expect(resultRegion(page)).toHaveText(
      `Placed answer choice flamingo in ${AREA} drop area.`
    );
    await expect(pool).toBeFocused();
  });

  test('row 14: removing a copy hands focus to the pool tile, which says the removal', async ({
    page,
  }) => {
    await poolTile(page).focus();
    await pressInTurn(page, ['Enter', 'Tab', 'Enter']);
    await expect.poll(() => areasHolding(page)).toEqual([0]);

    await placedTile(page).focus();
    // The carry starts over the area the copy is in; the next Tab reaches the pool.
    await pressInTurn(page, ['Enter', 'Tab']);
    await expectSaid(
      page,
      `Press ENTER to remove selected answer choice flamingo from ${AREA} drop area or ESC to cancel.`
    );
    await pressInTurn(page, ['Enter']);

    await expect.poll(() => areasHolding(page)).toEqual([]);
    await expect(poolTile(page)).toBeFocused();
    await expect(async () => {
      expect(await focusedName(page)).toBe(
        `Removed answer choice flamingo from ${AREA} drop area. Answer choice: flamingo`
      );
    }).toPass({ timeout: 3000 });
  });
});

/**
 * Row 13 for a reusable choice needs several drop areas, which the flamingos demo does not have: the venn
 * demo, switched to reusable choices. A move gives the copy a new id, so the area it lands in has to take
 * focus itself, and its name says the move.
 */
test.describe('image-cloze-association: a reusable choice moved between drop areas', () => {
  test('row 13: focus follows the copy to the other area, which says the move', async ({
    page,
  }) => {
    await recordDragMessages(page);
    await page.goto('/image-cloze-association/source?demo=venn');
    await page.locator('[data-testid="source-editor"]').waitFor({ timeout: 60_000 });
    const model = await getModelFromSource(page);
    await updateModelInSource(page, { ...model, duplicate_responses: true });
    await switchTab(page, 'deliver');
    await expect(choice(page, 'grass')).toBeVisible();

    // Place a copy of grass in the first area Tab reaches.
    await choice(page, 'grass').focus();
    await pressInTurn(page, ['Enter', 'Tab', 'Enter']);
    await expect.poll(() => areasHolding(page)).toHaveLength(1);
    const first = (await areasHolding(page))[0];
    // Reusable, so grass is still in the pool after it is placed.
    await expect(
      deliveryContainer(page)
        .getByRole('group', { name: 'Choices list', exact: true })
        .getByRole('button', { name: /^(.+\. )?Answer choice: grass$/ })
    ).toHaveCount(1);

    // Carry the copy on to the next area.
    await deliveryContainer(page)
      .getByRole('button', { name: /^Answer choice: grass in drop area / })
      .first()
      .focus();
    await pressInTurn(page, ['Enter', 'Tab', 'Enter']);

    await expect.poll(() => areasHolding(page)).toHaveLength(1);
    await expect.poll(async () => (await areasHolding(page))[0]).not.toBe(first);
    await expect(async () => {
      expect(await focusedName(page)).toMatch(
        /^Moved answer choice grass from .+ drop area to .+ drop area\. Answer choice: grass in drop area .+$/
      );
    }).toPass({ timeout: 3000 });
  });
});
