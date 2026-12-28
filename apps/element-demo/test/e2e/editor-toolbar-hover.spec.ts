/**
 * PIE-1868: rolling over a rich-text editor toolbar button shows the button's keyboard focus ring,
 * and leaves its colours as they are, so a rolled-over button no longer looks pressed. Each button
 * keeps its own focus ring: the React editor's formatting buttons have no gap, its Done button and
 * the Svelte editor's buttons a 2px one.
 */
import { expect, type Locator, type Page, test } from '@playwright/test';

type Look = { outline: string; outlineOffset: string; color: string; background: string };

const look = (button: Locator): Promise<Look> =>
  button.evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      outline: `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`,
      outlineOffset: style.outlineOffset,
      color: style.color,
      background: style.backgroundColor,
    };
  });

/**
 * The button's look at rest, rolled over and with keyboard focus, read in that order. `focusVia`
 * gives keyboard focus where Tab cannot reach the button from the one before it.
 */
async function looks(
  page: Page,
  text: Locator,
  button: Locator,
  focusVia?: () => Promise<Locator>
) {
  await page.mouse.move(0, 0);
  const rest = await look(button);

  await button.hover();
  const hover = await look(button);

  // Out to the control before it and back, so the button takes focus from the keyboard: Firefox
  // and MUI's Done button show no focus for a script's focus.
  await page.mouse.move(0, 0);
  let focused = button;
  if (focusVia) {
    focused = await focusVia();
  } else {
    await button.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
  }
  await expect(focused).toBeFocused();
  const focus = await look(focused);
  await text.focus();

  return { rest, hover, focus };
}

/** Rolled over, the button wears its focus ring and nothing else changes. */
function expectFocusRingOnHover({ rest, hover, focus }: { rest: Look; hover: Look; focus: Look }) {
  expect(rest.outline).toMatch(/^none /);
  expect(focus.outline).not.toMatch(/^none /);
  expect(hover.outline).toBe(focus.outline);
  expect(hover.outlineOffset).toBe(focus.outlineOffset);
  expect(hover.color).toBe(rest.color);
  expect(hover.background).toBe(rest.background);
}

type Surface = {
  name: string;
  route: string;
  text: (page: Page) => Locator;
  toolbar: string;
  /** Waits for a toggle button to show it is pressed, where the surface has one. */
  pressed?: (button: Locator) => Promise<void>;
  buttons: Array<{
    name: string;
    find: (toolbar: Locator) => Locator;
    /** Opens what shows the button, with focus left in the text. */
    open?: (toolbar: Locator) => Promise<void>;
    /** Gives keyboard focus to a button that looks like this one, and returns it. */
    focusVia?: (toolbar: Locator) => Promise<Locator>;
  }>;
};

const surfaces: Surface[] = [
  {
    name: 'extended-text-entry response (React editor)',
    route: '/extended-text-entry/deliver?mode=gather&role=student',
    text: (page) => page.locator('[contenteditable="true"]').first(),
    toolbar: '.pie-toolbar.focused',
    pressed: (button) => expect(button).toHaveAttribute('aria-pressed', 'true'),
    buttons: [
      { name: 'Italic', find: (bar) => bar.getByRole('button', { name: 'Italic', exact: true }) },
      { name: 'Done', find: (bar) => bar.getByRole('button', { name: 'Done' }) },
    ],
  },
  {
    name: 'passage authoring field (React editor)',
    route: '/passage/author',
    text: (page) => page.locator('[contenteditable="true"]').nth(1),
    toolbar: '.pie-toolbar.focused',
    buttons: [
      {
        name: 'Text alignment',
        find: (bar) => bar.getByRole('button', { name: 'Text alignment' }),
      },
      {
        name: 'the Center option',
        open: (bar) => bar.getByRole('button', { name: 'Text alignment' }).click(),
        find: (bar) => bar.getByRole('button', { name: 'Center', exact: true }),
        // The options close when the text loses focus. From the keyboard, Enter on the menu button
        // opens them and moves focus to the current one, which has the same look as the others.
        focusVia: async (bar) => {
          const trigger = bar.getByRole('button', { name: 'Text alignment' });
          await trigger.focus();
          await trigger.press('Enter');
          return bar.locator('[role="group"] button:focus');
        },
      },
    ],
  },
  {
    name: 'simple-cloze authoring field (Svelte editor)',
    route: '/simple-cloze/author',
    text: (page) => page.locator('.pie-editable-html [contenteditable="true"]').first(),
    toolbar: '.pie-editable-html .toolbar.focused',
    // The Svelte editor marks a pressed button with a class only; its look does not change yet.
    pressed: (button) => expect(button).toHaveClass(/\bactive\b/),
    buttons: [
      { name: 'Italic', find: (bar) => bar.getByRole('button', { name: 'Italic', exact: true }) },
      { name: 'Done', find: (bar) => bar.locator('.done-btn') },
      { name: 'Text alignment', find: (bar) => bar.locator('.align-dropdown > button') },
      {
        name: 'the Align Center option',
        open: (bar) => bar.locator('.align-dropdown > button').click(),
        find: (bar) => bar.locator('.align-menu-btn').nth(1),
      },
    ],
  },
];

async function openToolbar(page: Page, surface: Surface) {
  await page.goto(surface.route);
  const text = surface.text(page);
  await text.waitFor({ timeout: 60_000 });
  await text.focus();
  const toolbar = page.locator(surface.toolbar).first();
  await expect(toolbar).toBeVisible();
  return { text, toolbar };
}

test.describe('editor toolbar rollover', () => {
  for (const surface of surfaces) {
    for (const button of surface.buttons) {
      test(`${surface.name}: ${button.name} shows its keyboard focus ring on rollover`, async ({
        page,
      }) => {
        const { text, toolbar } = await openToolbar(page, surface);
        await button.open?.(toolbar);
        const found = button.find(toolbar);
        await expect(found).toBeVisible();

        expectFocusRingOnHover(
          await looks(page, text, found, button.focusVia && (() => button.focusVia?.(toolbar)))
        );
      });
    }

    test(`${surface.name}: a pressed button keeps its pressed look on rollover`, async ({
      page,
    }) => {
      const { pressed } = surface;
      test.skip(!pressed, 'no formatting button here');
      const { text, toolbar } = await openToolbar(page, surface);
      const bold = toolbar.getByRole('button', { name: 'Bold', exact: true });
      await bold.click();
      // Typing applies the mark, which the Svelte editor waits for to mark the button pressed.
      await page.keyboard.type('x');
      await pressed?.(bold);

      expectFocusRingOnHover(await looks(page, text, bold));
    });
  }

  test('extended-text-entry response (React editor): a disabled button shows no ring on rollover', async ({
    page,
  }) => {
    const { toolbar } = await openToolbar(page, surfaces[0]);
    const redo = toolbar.getByRole('button', { name: 'Redo' });
    await expect(redo).toBeDisabled();
    await page.mouse.move(0, 0);
    const rest = await look(redo);

    // A disabled button takes no pointer events in some engines, so the pointer is moved onto it.
    const box = await redo.boundingBox();
    if (!box) throw new Error('Redo has no box');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    expect(await look(redo)).toEqual(rest);
  });
});
