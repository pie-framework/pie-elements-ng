import { expect, type Locator, type Page, test } from '@playwright/test';

import { deliveryContainer, openDeliverRoute, waitForMathRendering } from './test-helpers';

// PIE-1664: each choice state paints the theme's fill, text colour and outline for it. The tokens are
// set on the delivery container to stand in for a theme, and win over the variant sheets' own row
// colours, which apply where no theme sets them.
const TILE_DEMO = 'variant-sel-r1-plusggg';
const ROW_DEMO = 'variant-sr-vic';
const TOKENS = {
  '--pie-choice-hover-bg': 'rgb(1, 2, 3)',
  '--pie-choice-selected-bg': 'rgb(4, 5, 6)',
  '--pie-choice-hover-color': 'rgb(11, 12, 13)',
  '--pie-choice-selected-color': 'rgb(14, 15, 16)',
  '--pie-choice-hover-outline': 'rgb(21, 22, 23)',
  '--pie-background': 'rgb(31, 32, 33)',
  '--pie-text': 'rgb(41, 42, 43)',
  '--pie-focus-keyboard-outline': 'rgb(51, 52, 53)',
};

async function open(page: Page, demo: string) {
  await openDeliverRoute(page, 'mc-populated-blank', demo);
  await waitForMathRendering(page);
  const root = deliveryContainer(page);
  await root.evaluate((el, tokens) => {
    for (const [token, value] of Object.entries(tokens))
      (el as HTMLElement).style.setProperty(token, value);
  }, TOKENS);
  return root.locator('.pie-choice');
}

// color-mix serializes as color(srgb …), so compare colours as #rrggbb.
const byte = (n: number) => Math.round(n).toString(16).padStart(2, '0');
const normalize = (value: string) =>
  value
    .replace(
      /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)\)/g,
      (_, r, g, b) => `#${[r, g, b].map((c: string) => byte(Number(c) * 255)).join('')}`
    )
    .replace(
      /rgb\((\d+), (\d+), (\d+)\)/g,
      (_, r, g, b) => `#${[r, g, b].map((c: string) => byte(Number(c))).join('')}`
    );

const style = async (target: Locator, property: string) =>
  normalize(
    await target.evaluate((el, name) => getComputedStyle(el).getPropertyValue(name), property)
  );

const hex = (rgb: string) => normalize(rgb);

test('a hovered tile takes the theme hover fill, text colour and dashed outline', async ({
  page,
}) => {
  const choices = await open(page, TILE_DEMO);
  const tile = choices.nth(1).locator('.pie-choice-tile');

  await tile.hover();
  await expect
    .poll(() => style(tile, 'background-color'))
    .toBe(hex(TOKENS['--pie-choice-hover-bg']));
  expect(await style(tile, 'color')).toBe(hex(TOKENS['--pie-choice-hover-color']));
  expect(await style(tile, 'outline-style')).toBe('dashed');
  expect(await style(tile, 'outline-color')).toBe(hex(TOKENS['--pie-choice-hover-outline']));
});

test("a selected tile rings its radio in the page colour and bands its focus ring in the tile's text colour", async ({
  page,
}) => {
  const choices = await open(page, TILE_DEMO);
  const radio = (n: number) => choices.nth(n).locator('input[type="radio"]');
  const ring = (n: number) => style(radio(n), 'box-shadow');

  await radio(2).check();
  await page.mouse.move(0, 0);
  expect(await ring(2)).toBe(`${hex(TOKENS['--pie-background'])} 0px 0px 0px 2px`);
  // On the page the radio needs no ring of its own.
  expect(await ring(0)).toBe('rgba(0, 0, 0, 0) 0px 0px 0px 2px');

  await page.keyboard.press('ArrowLeft');
  await expect(radio(1)).toBeChecked();
  const tile = choices.nth(1).locator('.pie-choice-tile');
  await expect
    .poll(() => style(tile, 'background-color'))
    .toBe(hex(TOKENS['--pie-choice-selected-bg']));
  expect(await style(tile, 'color')).toBe(hex(TOKENS['--pie-choice-selected-color']));
  expect(await radio(1).evaluate((el) => el.matches(':focus-visible'))).toBe(true);
  expect(await ring(1)).toBe(
    `${hex(TOKENS['--pie-background'])} 0px 0px 0px 2px, ${hex(TOKENS['--pie-choice-selected-color'])} 0px 0px 0px 4px`
  );
  expect(await style(radio(1), 'outline-color')).toBe(hex(TOKENS['--pie-focus-keyboard-outline']));
  expect(await style(radio(1), 'outline-offset')).toBe('4px');
});

// A selected answer's content reads the state's colours, and its images and tables keep the page's.
test("a selected answer's content takes the state's colours, and its tables and images the page's", async ({
  page,
}) => {
  const choices = await open(page, TILE_DEMO);
  await choices.nth(1).locator('input[type="radio"]').check();
  await page.mouse.move(0, 0);
  const label = choices.nth(1).locator('.pie-choice-label');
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

  const probe = (id: string) => label.locator(`#${id}`);
  expect(await style(probe('zz-box'), 'border-top-color')).toBe(
    hex(TOKENS['--pie-choice-selected-color'])
  );
  expect(await style(probe('zz-box'), 'background-color')).toBe(
    hex(TOKENS['--pie-choice-selected-bg'])
  );
  // A highlight's fill is chosen against the page's ink, so highlighted text takes it.
  expect(await style(probe('zz-box'), '--pie-annotation-highlight-color')).toBe(
    hex(TOKENS['--pie-text'])
  );
  expect(await style(probe('zz-em'), 'color')).toBe(hex(TOKENS['--pie-choice-selected-color']));
  expect(await style(probe('zz-em'), 'text-decoration-color')).toBe(
    hex(TOKENS['--pie-choice-selected-color'])
  );
  expect(await style(probe('zz-table'), 'background-color')).toBe(hex(TOKENS['--pie-background']));
  expect(await style(probe('zz-table'), 'color')).toBe(hex(TOKENS['--pie-text']));
  expect(await style(probe('zz-table').locator('td'), 'border-top-color')).toBe(
    hex(TOKENS['--pie-text'])
  );
  expect(await style(probe('zz-img'), 'background-color')).toBe(hex(TOKENS['--pie-background']));
  expect(await style(probe('zz-marked'), 'background-color')).toBe(hex(TOKENS['--pie-background']));
});

test("a variant's fixed row colours give way to the theme's states", async ({ page }) => {
  const choices = await open(page, ROW_DEMO);
  const row = choices.nth(1);
  const label = row.locator('.pie-choice-label-wrap');

  await choices.nth(2).hover();
  await expect
    .poll(() => style(choices.nth(2), 'background-color'))
    .toBe(hex(TOKENS['--pie-choice-hover-bg']));
  expect(await style(choices.nth(2).locator('.pie-choice-label-wrap'), 'color')).toBe(
    hex(TOKENS['--pie-choice-hover-color'])
  );
  expect(await style(choices.nth(2), 'outline-style')).toBe('dashed');

  await row.locator('input[type="radio"]').check();
  await page.mouse.move(0, 0);
  await expect
    .poll(() => style(row, 'background-color'))
    .toBe(hex(TOKENS['--pie-choice-selected-bg']));
  expect(await style(label, 'color')).toBe(hex(TOKENS['--pie-choice-selected-color']));
});

// Host beats variant: with no choice token set a variant's colours show, and a fill token alone takes
// the page ink, as the variant's text colour is chosen against its own fill.
for (const [demo, given, keep, fill, ink] of [
  [ROW_DEMO, 'no choice token', [], '#fcfcd3', '#000000'],
  [
    ROW_DEMO,
    'a fill token only',
    ['--pie-choice-selected-bg'],
    hex(TOKENS['--pie-choice-selected-bg']),
    hex(TOKENS['--pie-text']),
  ],
  [TILE_DEMO, 'no choice token', [], '#fcfcd3', '#000000'],
  [
    TILE_DEMO,
    'a fill token only',
    ['--pie-choice-selected-bg'],
    hex(TOKENS['--pie-choice-selected-bg']),
    hex(TOKENS['--pie-text']),
  ],
] as const) {
  test(`${demo} paints a selected answer under ${given}`, async ({ page }) => {
    const choices = await open(page, demo);
    await deliveryContainer(page).evaluate(
      (el, kept) => {
        for (const token of [
          '--pie-choice-hover-bg',
          '--pie-choice-selected-bg',
          '--pie-choice-hover-color',
          '--pie-choice-selected-color',
          '--pie-choice-hover-outline',
        ]) {
          if (!kept.includes(token)) (el as HTMLElement).style.removeProperty(token);
        }
      },
      [...keep]
    );
    const row = choices.nth(1);
    const painted = demo === TILE_DEMO ? row.locator('.choice-tile') : row;
    const text = demo === TILE_DEMO ? painted : row.locator('.pie-choice-label-wrap');

    await row.locator('input[type="radio"]').check();
    await page.mouse.move(0, 0);
    await expect.poll(() => style(painted, 'background-color')).toBe(fill);
    expect(await style(text, 'color')).toBe(ink);
  });
}
