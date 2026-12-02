import { expect, type Locator, type Page, test } from '@playwright/test';

// PIE-1664: the answer box's hover is a CSS selector (`:hover` with `:has()`), which the unit tests
// cannot match. A host's choice fills are stood in for by setting the tokens on the element.
const DELIVER_URL = '/multiple-choice/deliver?mode=gather&role=student&demo=radio-simple';
const HOVER_FILL = 'rgb(1, 2, 3)';
const SELECTED_FILL = 'rgb(4, 5, 6)';
const HOVER_COLOR = 'rgb(11, 12, 13)';
const SELECTED_COLOR = 'rgb(14, 15, 16)';
const HOVER_OUTLINE = 'rgb(21, 22, 23)';
const PAGE = 'rgb(31, 32, 33)';
const PAGE_INK = 'rgb(41, 42, 43)';

async function open(page: Page) {
  await page.goto(DELIVER_URL);
  const element = page.locator('multiple-choice-element');
  await expect(element.locator('.choice').nth(2)).toBeVisible({ timeout: 30_000 });
  await element.evaluate(
    (el, fills) => {
      for (const [token, value] of Object.entries(fills))
        (el as HTMLElement).style.setProperty(token, value);
    },
    {
      '--pie-choice-hover-bg': HOVER_FILL,
      '--pie-choice-selected-bg': SELECTED_FILL,
      '--pie-choice-hover-color': HOVER_COLOR,
      '--pie-choice-selected-color': SELECTED_COLOR,
      '--pie-choice-hover-outline': HOVER_OUTLINE,
      '--pie-background': PAGE,
      '--pie-text': PAGE_INK,
    }
  );
  return element.locator('.choice');
}

const fill = (box: Locator) => box.evaluate((el) => getComputedStyle(el).backgroundColor);
// The answer's own text, inside the label that carries the state colour.
const textColor = (box: Locator) =>
  box.locator('.prompt-label').evaluate((el) => getComputedStyle(el).color);
const outline = (box: Locator) =>
  box.evaluate((el) => {
    const computed = getComputedStyle(el);
    return `${computed.outlineWidth} ${computed.outlineStyle}`;
  });

test('fills a hovered answer with the theme choice hover fill', async ({ page }) => {
  const boxes = await open(page);

  await boxes.nth(1).hover();
  await expect.poll(() => fill(boxes.nth(1))).toBe(HOVER_FILL);
  expect(await fill(boxes.nth(0))).not.toBe(HOVER_FILL);
});

test('fills the selected answer with the theme choice selected fill, hovered or not', async ({
  page,
}) => {
  const boxes = await open(page);

  await boxes.nth(1).locator('label').click();
  await expect.poll(() => fill(boxes.nth(1))).toBe(SELECTED_FILL);
  await page.mouse.move(0, 0);
  expect(await fill(boxes.nth(1))).toBe(SELECTED_FILL);
});

test('outlines the selected answer in the theme choice selected outline, and only that one', async ({
  page,
}) => {
  const boxes = await open(page);
  await page
    .locator('multiple-choice-element')
    .evaluate((el) =>
      (el as HTMLElement).style.setProperty('--pie-choice-selected-outline', 'rgb(7, 8, 9)')
    );
  const shadow = (box: Locator) => box.evaluate((el) => getComputedStyle(el).boxShadow);

  await boxes.nth(1).locator('label').click();
  await expect.poll(() => shadow(boxes.nth(1))).toBe('rgb(7, 8, 9) 0px 0px 0px 2px inset');
  expect(await shadow(boxes.nth(0))).toBe('none');
});

test("paints each state's text in the theme's colour for it", async ({ page }) => {
  const boxes = await open(page);

  await boxes.nth(1).locator('label').click();
  await boxes.nth(2).hover();
  await expect.poll(() => textColor(boxes.nth(1))).toBe(SELECTED_COLOR);
  await expect.poll(() => textColor(boxes.nth(2))).toBe(HOVER_COLOR);
  expect(await textColor(boxes.nth(0))).not.toMatch(/^rgb\(1[14], 1[25], 1[36]\)$/);
});

test('outlines a hovered answer 2px dashed in the theme choice hover outline', async ({ page }) => {
  const boxes = await open(page);

  await boxes.nth(1).hover();
  await expect.poll(() => outline(boxes.nth(1))).toBe('2px dashed');
  expect(await boxes.nth(1).evaluate((el) => getComputedStyle(el).outlineColor)).toBe(
    HOVER_OUTLINE
  );
  expect(await outline(boxes.nth(0))).toMatch(/ none$/);
});

// The control and its keyboard ring hold on any fill: the icon sits on the page colour, and the ring
// keeps a band of the state's text colour between it and the fill.
test("keeps the radio on the page colour and bands its focus ring in the state's text colour", async ({
  page,
}) => {
  const boxes = await open(page);
  const radio = boxes.nth(1).locator('.MuiRadio-root');

  await boxes.nth(2).locator('label').click();
  await page.mouse.move(0, 0);
  await page.keyboard.press('ArrowUp');
  await expect(radio).toHaveClass(/Mui-focusVisible/);
  await expect.poll(() => fill(boxes.nth(1))).toBe(SELECTED_FILL);
  expect(
    await radio
      .locator('> span:not(.MuiTouchRipple-root)')
      .evaluate((el) => getComputedStyle(el).backgroundColor)
  ).toBe(PAGE);
  expect(await radio.evaluate((el) => getComputedStyle(el).boxShadow)).toBe(
    `${SELECTED_COLOR} 0px 0px 0px 2px inset`
  );
});

// A selected answer's content reads the state's colours, and its images and tables keep the page's.
test("gives a selected answer's content the state's colours, and its tables and images the page's", async ({
  page,
}) => {
  const boxes = await open(page);
  await boxes.nth(1).locator('label').click();
  await page.mouse.move(0, 0);
  await expect.poll(() => fill(boxes.nth(1))).toBe(SELECTED_FILL);
  const label = boxes.nth(1).locator('.prompt-label');
  await label.evaluate((el) => {
    el.insertAdjacentHTML(
      'beforeend',
      '<span id="zz-box" style="border:1px solid var(--pie-border); background:var(--pie-background)">box</span>' +
        '<span id="zz-em" style="color:var(--pie-content-emphasis); text-decoration:underline var(--pie-annotation-underline)">em</span>' +
        '<table id="zz-table"><tr><td style="border:1px solid var(--pie-text)">cell</td></tr></table>' +
        '<img id="zz-img" alt="art" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">' +
        '<img id="zz-marked" alt="art" data-pie-authored-fill="light" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">'
    );
    // Stands in for pie-theme's scheme rule, which drops a light authored fill from the page.
    document.body.setAttribute('data-color-scheme', 'zz-probe');
    document.head.insertAdjacentHTML(
      'beforeend',
      '<style>[data-color-scheme] img[data-pie-authored-fill="light"] { background-color: transparent !important; }</style>'
    );
  });
  const css = (id: string, property: string) =>
    label
      .locator(`#${id}`)
      .evaluate((el, name) => getComputedStyle(el).getPropertyValue(name), property);

  expect(await css('zz-box', 'border-top-color')).toBe(SELECTED_COLOR);
  expect(await css('zz-box', 'background-color')).toBe(SELECTED_FILL);
  // A highlight's fill is chosen against the page's ink, so highlighted text takes it.
  expect(await css('zz-box', '--pie-annotation-highlight-color')).toBe(PAGE_INK);
  expect(await css('zz-em', 'color')).toBe(SELECTED_COLOR);
  expect(await css('zz-em', 'text-decoration-color')).toBe(SELECTED_COLOR);
  expect(await css('zz-table', 'background-color')).toBe(PAGE);
  expect(await css('zz-table', 'color')).toBe(PAGE_INK);
  expect(
    await label.locator('#zz-table td').evaluate((el) => getComputedStyle(el).borderTopColor)
  ).toBe(PAGE_INK);
  expect(await css('zz-img', 'background-color')).toBe(PAGE);
  expect(await css('zz-marked', 'background-color')).toBe(PAGE);
});

// Host beats item: a choice token the theme sets wins over the item's authored look, and with none
// set the authored look shows, its text the black or white that reads on an authored fill. The
// authored ink is chosen against the authored fill, so a fill token alone takes the page ink.
const PRECEDENCE: ReadonlyArray<
  readonly [string, Record<string, string>, readonly string[], string, readonly number[]]
> = [
  [
    'no choice token',
    { selectedAnswerBackgroundColor: '#1a237e' },
    [],
    'rgb(26, 35, 126)',
    [255, 255, 255],
  ],
  [
    'no choice token',
    { selectedAnswerBackgroundColor: '#fcfcd3' },
    [],
    'rgb(252, 252, 211)',
    [0, 0, 0],
  ],
  ['no choice token', { selectedAnswerStrokeColor: 'red' }, [], 'rgba(0, 0, 0, 0)', [41, 42, 43]],
  [
    'a fill token only',
    { selectedAnswerBackgroundColor: '#1a237e' },
    ['--pie-choice-selected-bg'],
    SELECTED_FILL,
    [41, 42, 43],
  ],
  [
    'every choice token',
    { selectedAnswerBackgroundColor: '#1a237e' },
    ['--pie-choice-selected-bg', '--pie-choice-selected-color'],
    SELECTED_FILL,
    [14, 15, 16],
  ],
];

for (const [given, authoredLook, tokens, expectedFill, ink] of PRECEDENCE) {
  test(`paints a selected answer authoring ${Object.keys(authoredLook)[0]} ${Object.values(authoredLook)[0]} under ${given}`, async ({
    page,
  }) => {
    const boxes = await open(page);
    await page.locator('multiple-choice-element').evaluate(
      async (el, { model, keep }) => {
        for (const token of [
          '--pie-choice-hover-bg',
          '--pie-choice-selected-bg',
          '--pie-choice-hover-color',
          '--pie-choice-selected-color',
          '--pie-choice-hover-outline',
        ]) {
          if (!keep.includes(token)) (el as HTMLElement).style.removeProperty(token);
        }
        const player = document.querySelector('pie-element-player') as unknown as {
          model: Record<string, unknown>;
        };
        player.model = { ...player.model, ...model };
      },
      { model: authoredLook, keep: [...tokens] }
    );
    await expect
      .poll(() => boxes.nth(1).evaluate((el) => el.getAttribute('style') ?? ''))
      .toMatch(/--mc-selected-(stroke|fill)/);

    await boxes.nth(1).locator('label').click();
    await page.mouse.move(0, 0);
    await expect(boxes.nth(1).locator('input')).toBeChecked();
    // color-mix serializes as color(srgb …), so compare the channels as bytes.
    const bytes = (value: string) =>
      value.startsWith('color(srgb')
        ? (value.match(/[\d.]+/g) ?? []).slice(0, 3).map((c) => Math.round(Number(c) * 255))
        : (value.match(/\d+/g) ?? []).slice(0, 3).map(Number);
    await expect.poll(() => fill(boxes.nth(1))).toBe(expectedFill);
    await expect.poll(async () => bytes(await textColor(boxes.nth(1)))).toEqual([...ink]);
  });
}

// A theme that predates the choice tokens: the selected fill sits further off the page than the
// hover, in either polarity.
const relativeLuminance = (value: string) => {
  const srgb = value.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/);
  const rgb = value.match(/rgba?\((\d+), (\d+), (\d+)/);
  const channels = srgb
    ? srgb.slice(1).map(Number)
    : (rgb ?? []).slice(1).map((c) => Number(c) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const PREDATING_PALETTES = {
  light: {
    page: '#ffffff',
    ink: '#000000',
    recessed: '#ecedf1',
    secondary: 'rgba(241, 241, 241, 1)',
  },
  dark: { page: '#000000', ink: '#ffffff', recessed: '#1a1a1a', secondary: '#222222' },
};

for (const [polarity, palette] of Object.entries(PREDATING_PALETTES)) {
  test(`puts the selected fill further off a ${polarity} page than the hover, with no choice tokens`, async ({
    page,
  }) => {
    await page.goto(DELIVER_URL);
    const element = page.locator('multiple-choice-element');
    const boxes = element.locator('.choice');
    await expect(boxes.nth(2)).toBeVisible({ timeout: 30_000 });
    await element.evaluate((el, p) => {
      const style = (el as HTMLElement).style;
      for (const state of ['hover', 'selected'])
        for (const part of ['bg', 'color', 'outline'])
          style.setProperty(`--pie-choice-${state}-${part}`, 'initial');
      style.setProperty('--pie-background', p.page);
      style.setProperty('--pie-text', p.ink);
      style.setProperty('--pie-background-dark', p.recessed);
      style.setProperty('--pie-secondary-background', p.secondary);
    }, palette);

    const pageLuminance = relativeLuminance(
      polarity === 'light' ? 'rgb(255, 255, 255)' : 'rgb(0, 0, 0)'
    );
    const offPage = async (box: Locator) =>
      Math.abs(relativeLuminance(await fill(box)) - pageLuminance);
    await boxes.nth(1).locator('label').click();
    // The click leaves the hover fill on the answer until the selection lands.
    await expect(boxes.nth(1).locator('input')).toBeChecked();
    await boxes.nth(2).hover();
    await expect.poll(() => fill(boxes.nth(2))).not.toBe('rgba(0, 0, 0, 0)');
    const hover = await offPage(boxes.nth(2));
    expect(hover).toBeGreaterThan(0);
    expect(await offPage(boxes.nth(1))).toBeGreaterThan(hover);
  });
}

test("shows no hover while the pointer is on one of the answer's own controls", async ({
  page,
}) => {
  const boxes = await open(page);
  await boxes.nth(1).evaluate((el) => {
    const button = document.createElement('button');
    button.textContent = 'Own control';
    el.firstElementChild?.append(button);
  });

  await boxes.nth(1).locator('button').hover();
  await expect.poll(() => fill(boxes.nth(1))).toBe('rgba(0, 0, 0, 0)');
  await boxes.nth(1).locator('label').hover();
  await expect.poll(() => fill(boxes.nth(1))).toBe(HOVER_FILL);
});

test('outlines the selected and hovered answers under forced colours', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  const boxes = await open(page);

  await boxes.nth(1).locator('label').click();
  await boxes.nth(2).hover();
  await expect.poll(() => outline(boxes.nth(1))).toBe('3px solid');
  await expect.poll(() => outline(boxes.nth(2))).toBe('2px dashed');
  expect(await outline(boxes.nth(0))).toMatch(/ none$/);
});
