import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  deliveryContainer,
  DND_DRAGGABLE,
  getSessionState,
  ICA_AREA,
  openDeliverRoute,
  openPlacementArea,
} from './test-helpers';
import {
  assertTouchEnabled,
  realDeviceTag,
  supportsTrustedTouch,
  touchDoubleTap,
  touchLongPress,
  touchSelect,
  touchTap,
} from './touch-helpers';

/**
 * Can a finger operate the elements a learner taps rather than drags?
 *
 * `graph-elements.touch.spec.ts` covers dragging. Most elements are operated by
 * a tap instead, and a tap is not a click: the browser sends pointer and touch
 * events, then compatibility mouse events, then a click, and on a touchscreen
 * `:hover` stays on whatever was tapped last. So these specs check, under the
 * `touch` and `touch-phone` projects (see playwright.config.ts):
 *
 * - a tap selects, and commits exactly one session change - a handler bound to
 *   both `mousedown` and `click` would toggle twice and land back where it was;
 * - a second tap deselects (or, for a radio, keeps the selection);
 * - once deselected, the choice looks exactly as it did before it was touched;
 * - a long-press neither opens a context menu nor selects text, and a
 *   double-tap neither zooms the page nor toggles more than its two taps do.
 *
 * `touch-webkit` runs the tap specs above in WebKit. The long-press,
 * double-tap and text-selection specs need trusted touch input, which only
 * Chromium offers (see touch-helpers.ts), so they skip there.
 */

type TapCase = {
  element: string;
  demoId?: string;
  /** Opens the delivery view; the default opens the demo's deliver route. */
  open?: (page: Page) => Promise<void>;
  /** The control a finger taps. */
  target: (root: Locator) => Locator;
  /** Taps that make one selection; defaults to one tap on `target`. */
  select?: (page: Page, root: Locator, target: Locator) => Promise<void>;
  /** How many selections the session records. */
  selections: (session: any) => number;
  /** A second tap on the same control deselects it, as a checkbox does; a radio stays selected. */
  toggles: boolean;
  /** The area whose look is compared before and after a select-deselect round trip. */
  look?: (target: Locator) => Locator;
  /** Set when the round-trip look is a confirmed touch defect; names the mechanism. */
  lookDefect?: string;
  /** Runs its second-tap test on BrowserStack's devices too (docs/DEVICE_TESTING.md). */
  realDevice?: true;
};

const visibleFirst = (root: Locator, selector: string) =>
  root.locator(selector).filter({ visible: true }).first();

const ENABLED_CHOICE = `${DND_DRAGGABLE}[aria-disabled="false"]`;

const labelOf = (input: Locator) => input.locator('xpath=ancestor::label[1]');

/**
 * A phone viewport can be narrower than the control: a wide map or graph scrolls inside the page,
 * and a finger scrolls it to the control first.
 */
const scrollIntoReach = (control: Locator) =>
  control.evaluate((el) => el.scrollIntoView({ block: 'nearest', inline: 'center' }));

/** Places a choice as a learner does without dragging: a tap on it, then one on where it goes. */
const tapInto =
  (area: (root: Locator) => Locator): TapCase['select'] =>
  async (page, root, target) => {
    await touchTap(page, target);
    await page.waitForTimeout(NEXT_TAP_MS);
    const destination = area(root);
    await scrollIntoReach(destination);
    await touchTap(page, destination);
  };

const CASES: TapCase[] = [
  {
    element: 'multiple-choice',
    demoId: 'radio-simple',
    target: (root) => visibleFirst(root, 'input[type="radio"]'),
    selections: (session) => session?.value?.length ?? 0,
    toggles: false,
  },
  {
    element: 'multiple-choice',
    demoId: 'basic-checkbox',
    target: (root) => visibleFirst(root, 'input[type="checkbox"]'),
    selections: (session) => session?.value?.length ?? 0,
    toggles: true,
    look: labelOf,
    realDevice: true,
  },
  {
    element: 'select-text',
    // Hidden sample tokens precede the selectable ones.
    target: (root) => visibleFirst(root, '.tokenRootClass[data-indexkey]'),
    selections: (session) => session?.selectedTokens?.length ?? 0,
    toggles: true,
    look: (token) => token,
  },
  {
    element: 'ebsr',
    // Part A's first choice.
    target: (root) => visibleFirst(root, 'input[type="checkbox"], input[type="radio"]'),
    selections: (session) => session?.value?.partA?.value?.length ?? 0,
    toggles: true,
    look: labelOf,
  },
  {
    element: 'inline-dropdown',
    target: (root) => visibleFirst(root, 'button[aria-haspopup="listbox"]'),
    // One tap opens the menu, a second picks an option from it.
    select: async (page, _root, target) => {
      await touchTap(page, target);
      const option = page
        .locator('[role="menuitem"], [role="option"]')
        .filter({ visible: true })
        .first();
      await touchTap(page, option);
    },
    selections: (session) => Object.keys(session?.value ?? {}).length,
    toggles: false,
  },
  {
    element: 'matrix',
    target: (root) => visibleFirst(root, 'input[type="radio"]'),
    selections: (session) => Object.keys(session?.value ?? {}).length,
    toggles: false,
  },
  {
    element: 'likert',
    target: (root) => visibleFirst(root, 'input[type="radio"]'),
    selections: (session) => (session?.value === undefined ? 0 : 1),
    toggles: false,
  },
  {
    element: 'hotspot',
    // The shapes are drawn on one canvas; the demo has a hotspot under its centre.
    target: (root) => visibleFirst(root, 'canvas'),
    selections: (session) => session?.answers?.length ?? 0,
    toggles: true,
    look: (canvas) => canvas,
  },
  {
    element: 'fraction-model',
    // Each part of the bar is a recharts rectangle; a tap shades it, a second unshades it.
    target: (root) => visibleFirst(root, '.recharts-bar-rectangle rect'),
    selections: (session) => session?.answers?.response?.length ?? 0,
    toggles: true,
    // No `look`: recharts animates the bar from script, which `animations: 'disabled'`
    // does not stop, so WebKit never finds the rectangle stable to screenshot.
  },
  {
    element: 'mc-populated-blank',
    demoId: 'variant-sr-vic',
    target: (root) => visibleFirst(root, 'input[type="radio"]'),
    selections: (session) => session?.value?.length ?? 0,
    toggles: false,
  },
  {
    element: 'simple-cloze',
    // A tap on a text entry focuses it; the answer is what is typed next. The
    // demo can start with a leftover value, so "selected" is the answer typed here.
    target: (root) => visibleFirst(root, 'input[type="text"]'),
    select: async (page, _root, target) => {
      await touchTap(page, target);
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.type('4');
    },
    selections: (session) => (session?.value === '4' ? 1 : 0),
    toggles: false,
  },
  {
    element: 'image-cloze-association',
    target: (root) => visibleFirst(root, ENABLED_CHOICE),
    select: tapInto((root) => root.locator(ICA_AREA).first()),
    selections: (session) => session?.answers?.length ?? 0,
    toggles: false,
  },
  {
    element: 'placement-ordering',
    open: openPlacementArea,
    target: (root) => visibleFirst(root, ENABLED_CHOICE),
    select: tapInto((root) => root.locator('[data-tile-id$=":target-0"]')),
    selections: (session) => (session?.value ?? []).filter(Boolean).length,
    toggles: false,
  },
];

/**
 * Counts the session changes the player reports, so a double toggle shows as two. Installed on the
 * loaded page rather than by `addInitScript`, which ends a BrowserStack iOS session.
 */
async function countSessionChanges(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __sessionChanges: number };
    w.__sessionChanges = 0;
    document.addEventListener(
      'session-changed',
      (event) => {
        if ((event.target as Element | null)?.tagName === 'PIE-ELEMENT-PLAYER') {
          w.__sessionChanges++;
        }
      },
      true
    );
  });
}

const sessionChanges = (page: Page) =>
  page.evaluate(() => (window as unknown as { __sessionChanges: number }).__sessionChanges);
const resetSessionChanges = (page: Page) =>
  page.evaluate(() => {
    (window as unknown as { __sessionChanges: number }).__sessionChanges = 0;
  });

/** Lets a stray second change arrive before the count is read. */
const SETTLE_MS = 750;

/**
 * Between a tap and the next on the same control. Playwright lifts a finger in
 * about 10ms and the element's session change can still be re-rendering, so a
 * back-to-back second tap lands on a control that has not settled (WebKit shows
 * it: the controlled checkbox is still unchecked). A person takes far longer.
 */
const NEXT_TAP_MS = 120;

async function openForTouch(
  page: Page,
  item: TapCase
): Promise<{ root: Locator; target: Locator }> {
  await (item.open?.(page) ?? openDeliverRoute(page, item.element, item.demoId));
  await countSessionChanges(page);
  await assertTouchEnabled(page);
  const root = deliveryContainer(page);
  await expect(root).toBeVisible();
  const target = item.target(root);
  await target.waitFor({ state: 'visible', timeout: 15_000 });
  await scrollIntoReach(target);
  await resetSessionChanges(page);
  return { root, target };
}

async function select(page: Page, item: TapCase, root: Locator, target: Locator) {
  await (item.select ? item.select(page, root, target) : touchTap(page, target));
}

async function expectSelections(page: Page, item: TapCase, count: number) {
  await expect
    .poll(async () => item.selections(await getSessionState(page)), { timeout: 10_000 })
    .toBe(count);
}

/** Taps land with ripples and transitions still running; screenshot the settled state. */
const settledShot = async (page: Page, area: Locator) => {
  await page.waitForTimeout(SETTLE_MS);
  return area.screenshot({ animations: 'disabled' });
};

test.describe('tap-operated elements under touch', () => {
  for (const item of CASES) {
    const title = item.demoId ? `${item.element} [demo=${item.demoId}]` : item.element;

    test(`${title}: a tap selects, with one session change`, async ({ page }) => {
      const { root, target } = await openForTouch(page, item);

      await select(page, item, root, target);

      await expectSelections(page, item, 1);
      await page.waitForTimeout(SETTLE_MS);
      expect(await sessionChanges(page)).toBe(1);
    });

    if (item.toggles) {
      test(`${title}: a second tap deselects`, realDeviceTag(item.realDevice), async ({ page }) => {
        const { root, target } = await openForTouch(page, item);

        await select(page, item, root, target);
        await expectSelections(page, item, 1);
        await page.waitForTimeout(NEXT_TAP_MS);
        await touchTap(page, target);

        await expectSelections(page, item, 0);
        await page.waitForTimeout(SETTLE_MS);
        expect(await sessionChanges(page)).toBe(2);
      });
    } else if (!item.select) {
      // Only for a control a single tap selects. A custom `select`, as in
      // inline-dropdown, opens a menu first, so a second tap there reopens the
      // menu rather than tapping the selected value again.
      test(`${title}: a second tap keeps the selection`, async ({ page }) => {
        const { root, target } = await openForTouch(page, item);

        await select(page, item, root, target);
        await expectSelections(page, item, 1);
        await page.waitForTimeout(NEXT_TAP_MS);
        await touchTap(page, target);

        await page.waitForTimeout(SETTLE_MS);
        await expectSelections(page, item, 1);
        expect(await sessionChanges(page)).toBe(1);
      });
    }

    const look = item.look;
    if (item.toggles && look) {
      const lookTest = item.lookDefect ? test.fixme : test;
      // Puts the defect in the report next to the skipped test, not only here.
      const details = item.lookDefect
        ? { annotation: { type: 'fixme', description: item.lookDefect } }
        : {};

      lookTest(`${title}: a deselected choice looks untouched`, details, async ({ page }) => {
        const { root, target } = await openForTouch(page, item);
        const area = look(target);
        const untouched = await settledShot(page, area);

        await select(page, item, root, target);
        await expectSelections(page, item, 1);
        const selected = await settledShot(page, area);
        // Guards the comparison below: if selecting changed nothing visible,
        // an unchanged deselected look would prove nothing.
        expect(selected.equals(untouched), 'selecting should change how the choice looks').toBe(
          false
        );

        await touchTap(page, target);
        await expectSelections(page, item, 0);
        const deselected = await settledShot(page, area);
        expect(deselected.equals(untouched), 'the deselected choice should look untouched').toBe(
          true
        );
      });
    }
  }
});

/**
 * The gestures a finger makes on a choice that are not a tap. A long-press is how
 * a touch device opens a context menu or starts selecting text, and either would
 * take the place of the choice responding; a double-tap is how it zooms.
 */
test.describe('long-press and double-tap on tap-operated elements', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(
      !(await supportsTrustedTouch(page)),
      'Playwright cannot send WebKit a long-press or a double-tap'
    );
  });

  /** Records every `contextmenu` event and whether anything cancelled it. */
  async function watchContextMenu(page: Page) {
    await page.addInitScript(() => {
      const w = window as unknown as { __contextMenus: boolean[] };
      w.__contextMenus = [];
      // Bubble phase on window: runs after every handler that could cancel it.
      window.addEventListener('contextmenu', (event) => {
        w.__contextMenus.push(event.defaultPrevented);
      });
    });
  }

  const openedContextMenus = (page: Page) =>
    page.evaluate(
      () =>
        (window as unknown as { __contextMenus: boolean[] }).__contextMenus.filter((p) => !p).length
    );

  for (const item of CASES) {
    const title = item.demoId ? `${item.element} [demo=${item.demoId}]` : item.element;

    test(`${title}: a long-press opens no context menu and selects no text`, async ({ page }) => {
      await watchContextMenu(page);
      const { target } = await openForTouch(page, item);

      await touchLongPress(page, target);
      await page.waitForTimeout(SETTLE_MS);

      expect(await openedContextMenus(page), 'a context menu would open').toBe(0);
      expect(
        await page.evaluate(() => String(getSelection())),
        'the long-press selected text'
      ).toBe('');
      // A long-press may act or not, but it must not act twice.
      expect(await sessionChanges(page)).toBeLessThanOrEqual(1);
    });

    // A custom `select` is a sequence (open a menu, then pick; focus, then type),
    // so two quick taps are not two taps on the same control.
    if (item.select) {
      continue;
    }

    test(`${title}: a double-tap acts once per tap`, async ({ page }) => {
      const { target } = await openForTouch(page, item);

      await touchDoubleTap(page, target);
      await page.waitForTimeout(SETTLE_MS);

      // A toggle takes both taps (select, deselect); a radio takes the first and keeps it.
      await expectSelections(page, item, item.toggles ? 0 : 1);
      expect(await sessionChanges(page)).toBe(item.toggles ? 2 : 1);
    });

    test(`${title}: a double-tap does not zoom the page`, async ({ page }, testInfo) => {
      // Only a mobile viewport honours the viewport meta tag and zooms at all.
      test.skip(!testInfo.project.use.isMobile, 'page zoom exists only with a mobile viewport');
      const { target } = await openForTouch(page, item);

      await touchDoubleTap(page, target);
      await page.waitForTimeout(SETTLE_MS);

      expect(await page.evaluate(() => window.visualViewport?.scale)).toBe(1);
    });
  }
});

/**
 * extended-text-entry's annotations are a scorer's tool: with `annotationsEnabled`
 * they are on in evaluate mode or for an instructor. A scorer selects a passage of
 * the response, and the annotation menu opens over it.
 */
test.describe('extended-text-entry annotations under touch', () => {
  const ANNOTATIONS_ROUTE =
    '/extended-text-entry/deliver?mode=evaluate&role=instructor&demo=annotations';

  async function openAnnotations(page: Page): Promise<Locator> {
    await page.goto(ANNOTATIONS_ROUTE);
    await page.waitForLoadState('networkidle');
    await assertTouchEnabled(page);
    const response = deliveryContainer(page).locator('p', { hasText: 'Plants need water' }).first();
    await response.waitFor({ state: 'visible', timeout: 15_000 });
    return response;
  }

  /** Selects the response's first word, "Plants". */
  const selectFirstWord = (response: Locator) =>
    response.evaluate((paragraph) => {
      const range = document.createRange();
      range.setStart(paragraph.firstChild as Node, 0);
      range.setEnd(paragraph.firstChild as Node, 'Plants'.length);
      const selection = getSelection() as Selection;
      selection.removeAllRanges();
      selection.addRange(range);
    });

  /** The menu lists the predefined annotations, "good" first among them. */
  const annotationMenu = (page: Page) =>
    page.locator('.MuiPopover-paper').filter({ hasText: 'good' });

  // The control for the touch test below: the same menu, the same check, opened
  // with a mouse. It proves the touch failure is the input, not the test.
  test('a mouse selection opens the annotation menu', async ({ page }) => {
    const response = await openAnnotations(page);
    const box = await response.boundingBox();
    if (!box) {
      throw new Error('The response has no bounding box');
    }
    const y = box.y + 8;

    await page.mouse.move(box.x + 2, y);
    await page.mouse.down();
    await page.mouse.move(box.x + 60, y, { steps: 5 });
    await page.mouse.up();

    await expect(annotationMenu(page)).toBeVisible();
  });

  // Selecting text by touch - long-press, then the selection handles - is a moved
  // touch, which gets no compatibility mouse events, so no `mouseup` arrives. The
  // annotation editor therefore also reads the selection once it settles.
  test('a touch selection opens the annotation menu', async ({ page }) => {
    test.skip(!(await supportsTrustedTouch(page)), 'touchSelect needs trusted touch input');
    const response = await openAnnotations(page);
    const box = await response.boundingBox();
    if (!box) {
      throw new Error('The response has no bounding box');
    }

    await touchSelect(page, { x: box.x + 20, y: box.y + 8 }, () => selectFirstWord(response));

    expect(await page.evaluate(() => String(getSelection()))).toBe('Plants');
    await expect(annotationMenu(page)).toBeVisible();
  });
});
