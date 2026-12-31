import React from 'react';
import { beforeAll, describe, it, expect, vi } from 'vitest';
import { loadLocale } from '@pie-element/shared-i18n';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { defaultTheme } from '@pie-lib/test-utils';

// MathJax loads off a CDN and has no bearing on the announcements.
vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const Root = (await import('../root')).ImageClozeAssociationComponent as React.ComponentType<Record<string, unknown>>;

const theme = defaultTheme;

beforeAll(() => loadLocale('es_ES'));

const base = {
  mode: 'gather',
  image: { src: 'sky.png', width: 400, height: 200, alt: 'a beach' },
  possibleResponses: ['<p>A</p>', '<p>B</p>'],
  responseContainers: [{ index: 0, x: 0, y: 0, width: '20%', height: '20%', ariaLabel: 'the sand' }],
};

const setup = (model: object = {}, session: object = { answers: [] }) => {
  const utils = render(
    <ThemeProvider theme={theme}>
      <Root model={{ ...base, ...model }} session={session} updateAnswer={vi.fn()} />
    </ThemeProvider>,
  );

  return { ...utils, region: utils.container.querySelector('[role="status"]') as HTMLElement };
};

const hiddenText = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>('div[style*="white-space: nowrap"]'))
    .filter((n) => n.getAttribute('role') !== 'status')
    .map((n) => n.textContent);

// A click placement's result is read in the name of the tile that takes focus where the choice lands (PIE-1792).
const focusedName = () => document.activeElement?.getAttribute('aria-label') ?? '';

describe('single drop area, end to end by click', () => {
  it('row 7: "drop area" without "a"', () => {
    const { region } = setup();

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: A' }));
    expect(region.textContent).toBe('Selected answer choice A. Use TAB to move to drop area.');
  });

  it('row 1: the intro has neither "each" nor "up to"', () => {
    const { container } = setup();

    expect(hiddenText(container)[0]).toBe(
      'The image shows a beach. It has 1 drop area, which can hold 1 answer choice. There are 2 answer choices, which cannot be reused.',
    );
  });

  it('row 12: a second choice replaces the first and says so', async () => {
    setup({}, { answers: [{ value: '<p>A</p>', containerIndex: 0 }] });

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: B' }));
    fireEvent.click(screen.getByRole('group', { name: 'the sand' }));
    await waitFor(() =>
      expect(focusedName()).toBe(
        'Placed answer choice B in the sand drop area. To make room for it, answer choice A was removed. Answer choice: B in drop area the sand',
      ),
    );
    // the replaced choice is back in the pool
    expect(screen.getByRole('button', { name: 'Answer choice: A' })).toBeInTheDocument();
  });

  it('row 14: removes a placed choice', async () => {
    setup({}, { answers: [{ value: '<p>A</p>', containerIndex: 0 }] });

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: A in drop area the sand' }));
    fireEvent.click(screen.getByRole('group', { name: 'Choices list' }));
    await waitFor(() => expect(focusedName()).toBe('Removed answer choice A from the sand drop area. Answer choice: A'));
  });

  it('row 3: a filled one-answer area reads on one line', () => {
    const { container } = setup({}, { answers: [{ value: '<p>A</p>', containerIndex: 0 }] });

    expect(hiddenText(container)).toContain('Drop area the sand contains answer choice A.');
  });
});

describe('announcement rules', () => {
  it('no intro outside gather mode', () => {
    expect(hiddenText(setup({ mode: 'evaluate' }).container)).toEqual([]);
    expect(hiddenText(setup({ mode: 'view' }).container)).toEqual([]);
  });

  it('no intro when the item is disabled', () => {
    expect(hiddenText(setup({ disabled: true }).container)).toEqual([]);
  });

  it('the intro reads in the item language', () => {
    const { container } = setup({ language: 'es_ES' });

    expect(hiddenText(container)[0]).not.toMatch(/^The image/);
  });

  it('reusable choices are read as reusable and stay in the pool after a placement', async () => {
    const { container } = setup({ duplicateResponses: true, possibleResponses: ['<p>A</p>'] });

    expect(hiddenText(container)[0]).toContain('There is 1 answer choice, which can be reused.');
    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: A' }));
    fireEvent.click(screen.getByRole('button', { name: 'the sand' }));
    await waitFor(() => expect(focusedName()).toMatch(/^Placed answer choice A in the sand drop area\. /));
    expect(screen.getAllByRole('button', { name: /Answer choice: A/ }).length).toBe(2);
  });

  it('a full area announces the limit, not a placement, and keeps its answers', async () => {
    setup(
      { maxResponsePerZone: 2, possibleResponses: ['<p>A</p>', '<p>B</p>', '<p>C</p>'] },
      { answers: [{ value: '<p>A</p>', containerIndex: 0 }, { value: '<p>B</p>', containerIndex: 0 }] },
    );

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: C' }));
    fireEvent.click(screen.getByRole('group', { name: 'the sand' }));
    // Said by the choice, which takes focus back (PIE-1792).
    await waitFor(() => expect(focusedName()).toMatch(/^You’ve reached the limit of 2 responses per area/));
    expect(focusedName()).not.toContain('Placed');
    expect(screen.getByRole('button', { name: /Answer choice: C$/ })).toBeInTheDocument();
  });

  it('a full area shows the same sentence on screen as the screen reader hears', async () => {
    setup(
      { maxResponsePerZone: 2, possibleResponses: ['<p>A</p>', '<p>B</p>', '<p>C</p>'] },
      { answers: [{ value: '<p>A</p>', containerIndex: 0 }, { value: '<p>B</p>', containerIndex: 0 }] },
    );

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: C' }));
    fireEvent.click(screen.getByRole('group', { name: 'the sand' }));

    const sentence =
      'You’ve reached the limit of 2 responses per area. To add another response, one must first be removed.';
    const shown = await screen.findAllByText(sentence);

    // once in the visible warning, once in the live region
    expect(shown.some((node) => node.getAttribute('role') !== 'status')).toBe(true);
    expect(screen.queryByText('Full')).toBeNull();
  });

  it('never announces progress or completion', async () => {
    const { region } = setup({ possibleResponses: ['<p>A</p>'] });

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: A' }));
    fireEvent.click(screen.getByRole('button', { name: 'the sand' }));
    await waitFor(() => expect(focusedName()).toMatch(/^Placed/));
    expect(focusedName()).not.toMatch(/\d+ of \d+|complete|filled/i);
    expect(region.textContent).not.toMatch(/\d+ of \d+|complete|filled/i);
  });

  it('selecting another choice announces the new selection', () => {
    const { region } = setup();

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: A' }));
    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: B' }));
    expect(region.textContent).toBe('Selected answer choice B. Use TAB to move to drop area.');
  });

  it('selecting the same choice twice in a row is announced each time', () => {
    const { region } = setup();
    const tile = () => screen.getByRole('button', { name: 'Answer choice: A' });

    fireEvent.click(tile());
    fireEvent.click(tile());
    expect(region.textContent).toBe('Answer choice A is no longer selected. Use TAB to move to an answer choice.');
    fireEvent.click(tile());
    expect(region.textContent).toBe('Selected answer choice A. Use TAB to move to drop area.');
  });
});

// dnd-kit's keyboard sensor needs a layout happy-dom does not have, so these drive the component's drag handlers
// with the events the sensor sends for Enter, Tab and Enter. The e2e spec runs the same drops with real keys.
describe('keyboard drops are read wherever focus ends up', () => {
  type Tile = { id: string; value: string; containerIndex?: number };
  type Instance = {
    state: { answers: Tile[]; possibleResponses: Tile[] };
    onDragStart: (event: object) => void;
    onDragEnd: (event: object) => void;
  };

  const twoAreas = [
    { index: 0, x: 0, y: 0, width: '20%', height: '20%', ariaLabel: 'left' },
    { index: 1, x: 50, y: 0, width: '20%', height: '20%', ariaLabel: 'right' },
  ];
  const reusable = { duplicateResponses: true, maxResponsePerZone: 7, possibleResponses: ['<p>A</p>'] };

  const mount = (model: object = {}) => {
    const ref = React.createRef<Instance>();
    const utils = render(
      <ThemeProvider theme={theme}>
        <Root ref={ref} model={{ ...base, ...model }} session={{ answers: [] }} updateAnswer={vi.fn()} />
      </ThemeProvider>,
    );

    return {
      ...utils,
      root: () => ref.current as Instance,
      region: utils.container.querySelector('[role="status"]') as HTMLElement,
    };
  };

  const pickUp = (root: Instance, tile: Tile) =>
    act(() =>
      root.onDragStart({
        active: { id: 'possible-response-' + tile.id, data: { current: tile } },
        activatorEvent: new KeyboardEvent('keydown', { code: 'Enter' }),
      }),
    );

  /** Focuses `element`, picks `tile` up with Enter and drops it on `target`: an area's index, or the pool. */
  const dropByKeyboard = (root: Instance, element: HTMLElement, tile: Tile, target: number | 'pool') => {
    const active = { id: 'possible-response-' + tile.id, data: { current: tile } };
    const over =
      target === 'pool'
        ? { id: 'ica-board', data: { current: {} } }
        : { id: 'response-container-' + target, data: { current: { containerIndex: target } } };

    element.focus();
    pickUp(root, tile);
    act(() => root.onDragEnd({ active, over }));
  };

  const focusedName = () => document.activeElement?.getAttribute('aria-label') ?? '';
  const slow = { timeout: 2000 };

  it('row 12, reusable: focus stays on the pool tile and the live region says the placement', async () => {
    const { root, region } = mount(reusable);
    const poolTile = screen.getByRole('button', { name: 'Answer choice: A' });

    dropByKeyboard(root(), poolTile, root().state.possibleResponses[0], 0);

    await waitFor(() => expect(region.textContent).toBe('Placed answer choice A in the sand drop area.'), slow);
    expect(document.activeElement).toBe(poolTile);
    expect(focusedName()).toBe('Answer choice: A');
    expect(root().state.answers).toHaveLength(1);
  });

  it('row 12, reusable: placing the same choice again is said again', async () => {
    const { root, region } = mount(reusable);
    const poolTile = screen.getByRole('button', { name: 'Answer choice: A' });

    dropByKeyboard(root(), poolTile, root().state.possibleResponses[0], 0);
    await waitFor(() => expect(region.textContent).toBe('Placed answer choice A in the sand drop area.'), slow);
    dropByKeyboard(root(), poolTile, root().state.possibleResponses[0], 0);

    // A live region speaks a change, so the repeat differs by a trailing space.
    await waitFor(() => expect(region.textContent).toBe('Placed answer choice A in the sand drop area. '), slow);
    expect(root().state.answers).toHaveLength(2);
  });

  it('row 14, reusable: the removed copy is gone, so focus goes to the pool tile, which says the removal', async () => {
    const { root } = mount(reusable);

    dropByKeyboard(root(), screen.getByRole('button', { name: 'Answer choice: A' }), root().state.possibleResponses[0], 0);
    const copy = root().state.answers[0];
    dropByKeyboard(root(), screen.getByRole('button', { name: /^Answer choice: A in drop area/ }), copy, 'pool');

    await waitFor(() => expect(focusedName()).toBe('Removed answer choice A from the sand drop area. Answer choice: A'));
    expect(root().state.answers).toEqual([]);
  });

  it('row 14, reusable: a second removal in a row refocuses the pool tile', async () => {
    const { root } = mount(reusable);
    const poolTile = () => screen.getByRole('button', { name: /Answer choice: A$/ });
    const placed = () => screen.getAllByRole('button', { name: /^Answer choice: A in drop area/ });

    dropByKeyboard(root(), poolTile(), root().state.possibleResponses[0], 0);
    dropByKeyboard(root(), poolTile(), root().state.possibleResponses[0], 0);
    const [first, second] = root().state.answers;

    dropByKeyboard(root(), placed()[0], first, 'pool');
    await waitFor(() => expect(focusedName()).toMatch(/^Removed answer choice A/));
    dropByKeyboard(root(), placed()[0], second, 'pool');

    await waitFor(() => expect(document.activeElement).toBe(poolTile()));
    expect(focusedName()).toBe('Removed answer choice A from the sand drop area. Answer choice: A');
    expect(root().state.answers).toEqual([]);
  });

  it('row 13, reusable: focus follows the copy to the other area, which says the move', async () => {
    const { root } = mount({ ...reusable, maxResponsePerZone: 1, responseContainers: twoAreas });

    dropByKeyboard(root(), screen.getByRole('button', { name: 'Answer choice: A' }), root().state.possibleResponses[0], 0);
    const copy = root().state.answers[0];
    dropByKeyboard(root(), screen.getByRole('button', { name: 'Answer choice: A in drop area left' }), copy, 1);

    await waitFor(() =>
      expect(focusedName()).toBe(
        'Moved answer choice A from left drop area to right drop area. Answer choice: A in drop area right',
      ),
    );
    expect(root().state.answers.map((a) => a.containerIndex)).toEqual([1]);
  });

  it('row 15, reusable: a copy dropped back on its own area stays put, keeps focus and ends the selection', async () => {
    const { root, region } = mount(reusable);

    dropByKeyboard(root(), screen.getByRole('button', { name: 'Answer choice: A' }), root().state.possibleResponses[0], 0);
    const copy = root().state.answers[0];
    const placed = screen.getByRole('button', { name: /^Answer choice: A in drop area/ });
    dropByKeyboard(root(), placed, copy, 0);

    await waitFor(
      () => expect(region.textContent).toBe('Answer choice A is no longer selected. Use TAB to move to an answer choice.'),
      slow,
    );
    expect(document.activeElement).toBe(placed);
    expect(root().state.answers).toEqual([copy]);
  });

  it('row 15: a choice dropped back on its own full area is not refused as one too many', async () => {
    const { root, region, container } = mount({ maxResponsePerZone: 2, possibleResponses: ['<p>A</p>', '<p>B</p>', '<p>C</p>'] });
    const pool = () => root().state.possibleResponses;

    dropByKeyboard(root(), screen.getByRole('button', { name: 'Answer choice: A' }), pool()[0], 0);
    dropByKeyboard(root(), screen.getByRole('button', { name: 'Answer choice: B' }), pool()[0], 0);
    const before = root().state.answers;
    dropByKeyboard(root(), screen.getByRole('button', { name: /^Answer choice: A in drop area/ }), before[0], 0);

    await waitFor(
      () => expect(region.textContent).toBe('Answer choice A is no longer selected. Use TAB to move to an answer choice.'),
      slow,
    );
    expect(root().state.answers).toEqual(before);
    expect(container.textContent).not.toContain('reached the limit');
  });

  it('row 12, not reusable: focus follows the choice into the area, which says the placement', async () => {
    const { root } = mount();

    dropByKeyboard(root(), screen.getByRole('button', { name: 'Answer choice: A' }), root().state.possibleResponses[0], 0);

    await waitFor(() =>
      expect(focusedName()).toBe('Placed answer choice A in the sand drop area. Answer choice: A in drop area the sand'),
    );
  });

  it('row 15, not reusable: a pool choice dropped on the pool keeps focus, so the live region says it', async () => {
    const { root, region } = mount();
    const poolTile = screen.getByRole('button', { name: 'Answer choice: B' });

    dropByKeyboard(root(), poolTile, root().state.possibleResponses[1], 'pool');

    await waitFor(
      () => expect(region.textContent).toBe('Answer choice B is no longer selected. Use TAB to move to an answer choice.'),
      slow,
    );
    expect(document.activeElement).toBe(poolTile);
    expect(focusedName()).toBe('Answer choice: B');
  });

  it('a new pick-up drops a result that has not been said yet', async () => {
    const { root, region } = mount(reusable);
    const tile = root().state.possibleResponses[0];

    dropByKeyboard(root(), screen.getByRole('button', { name: 'Answer choice: A' }), tile, 0);
    pickUp(root(), tile);

    await new Promise((resolve) => setTimeout(resolve, 1000));
    expect(region.textContent).toBe('');
  });
});

// A click or ENTER on a drop area or the pool leaves focus on it, which then is no longer a tab stop and was read
// as a "group" (PIE-1792). Focus goes to the tile where the choice lands instead, and its name says the result.
describe('click placements hand focus to where the choice lands', () => {
  const twoAreas = [
    { index: 0, x: 0, y: 0, width: '20%', height: '20%', ariaLabel: 'left' },
    { index: 1, x: 50, y: 0, width: '20%', height: '20%', ariaLabel: 'right' },
  ];
  const reusable = { duplicateResponses: true, maxResponsePerZone: 7, possibleResponses: ['<p>A</p>'] };
  // A target is a button while it can take the selection, and a group once it holds an answer.
  const target = (name: string) => screen.queryByRole('button', { name }) ?? screen.getByRole('group', { name });

  const placeByClick = (choice: RegExp | string, where: string) => {
    fireEvent.click(screen.getByRole('button', { name: choice }));
    const element = target(where);

    element.focus();
    fireEvent.click(element);
  };

  it('row 12, not reusable: focus goes to the placed choice, which says the placement', async () => {
    setup();

    placeByClick('Answer choice: A', 'the sand');

    await waitFor(() =>
      expect(focusedName()).toBe('Placed answer choice A in the sand drop area. Answer choice: A in drop area the sand'),
    );
  });

  it('row 12, reusable: focus goes to the new copy in the area, not the pool tile that stays', async () => {
    setup(reusable);

    placeByClick('Answer choice: A', 'the sand');

    await waitFor(() =>
      expect(focusedName()).toBe('Placed answer choice A in the sand drop area. Answer choice: A in drop area the sand'),
    );
  });

  it('row 13: focus follows the choice to the other area', async () => {
    setup({ responseContainers: twoAreas }, { answers: [{ value: '<p>A</p>', containerIndex: 0 }] });

    placeByClick('Answer choice: A in drop area left', 'right');

    await waitFor(() =>
      expect(focusedName()).toBe(
        'Moved answer choice A from left drop area to right drop area. Answer choice: A in drop area right',
      ),
    );
  });

  // dnd-kit would put focus back on a tile a live keyboard drag started from, which a reusable choice leaves in the
  // pool, after the tile the choice landed on took it.
  it('leaves focus after a drop to the element, not to dnd-kit', () => {
    const ref = React.createRef<{ render: () => React.ReactElement<{ accessibility: { restoreFocus?: boolean } }> }>();

    render(
      <ThemeProvider theme={theme}>
        <Root ref={ref} model={base} session={{ answers: [] }} updateAnswer={vi.fn()} />
      </ThemeProvider>,
    );

    expect(ref.current?.render().props.accessibility.restoreFocus).toBe(false);
  });

  // The warning is shown inline and takes no focus, so focus goes back to the choice, which says why.
  it('a full area hands focus back to the choice, which says the limit', async () => {
    setup(
      { maxResponsePerZone: 2, possibleResponses: ['<p>A</p>', '<p>B</p>', '<p>C</p>'] },
      { answers: [{ value: '<p>A</p>', containerIndex: 0 }, { value: '<p>B</p>', containerIndex: 0 }] },
    );

    placeByClick('Answer choice: C', 'the sand');

    await waitFor(() => expect(focusedName()).toMatch(/^You’ve reached the limit of 2 responses per area\. .* Answer choice: C$/));
  });

  it('row 14: focus goes to the pool tile, which says the removal', async () => {
    setup({}, { answers: [{ value: '<p>A</p>', containerIndex: 0 }] });

    placeByClick('Answer choice: A in drop area the sand', 'Choices list');

    await waitFor(() => expect(focusedName()).toBe('Removed answer choice A from the sand drop area. Answer choice: A'));
  });
});

describe('saved answers and moves keep every answer apart', () => {
  const twoAreas = [
    { index: 0, x: 0, y: 0, width: '20%', height: '20%', ariaLabel: 'left' },
    { index: 1, x: 50, y: 0, width: '20%', height: '20%', ariaLabel: 'right' },
  ];
  const placedIn = (label: string) => screen.queryAllByRole('button', { name: new RegExp(`in drop area ${label}$`) });

  it('placing a reusable choice keeps the saved answer of that choice', async () => {
    setup(
      { duplicateResponses: true, maxResponsePerZone: 7, possibleResponses: ['<p>A</p>'] },
      { answers: [{ value: '<p>A</p>', containerIndex: 0 }] },
    );

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: A' }));
    fireEvent.click(screen.getByRole('group', { name: 'the sand' }));

    await waitFor(() => expect(placedIn('the sand')).toHaveLength(2));
  });

  it('removing a saved answer leaves a choice placed beside it after loading', async () => {
    setup(
      { maxResponsePerZone: 2, possibleResponses: ['<p>A</p>', '<p>B</p>', '<p>C</p>'] },
      { answers: [{ value: '<p>C</p>', containerIndex: 0 }] },
    );

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: A' }));
    fireEvent.click(screen.getByRole('group', { name: 'the sand' }));
    await waitFor(() => expect(placedIn('the sand')).toHaveLength(2));

    await new Promise((resolve) => setTimeout(resolve, 300));
    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: C in drop area the sand' }));
    fireEvent.click(screen.getByRole('group', { name: 'Choices list' }));

    // Back in the pool, where it takes focus and its name says the removal first.
    await waitFor(() => expect(screen.getByRole('button', { name: /Answer choice: C$/ })).toBeInTheDocument());
    expect(placedIn('the sand').map((tile) => tile.getAttribute('aria-label'))).toEqual([
      'Answer choice: A in drop area the sand',
    ]);
  });

  it('row 13, reusable: a copy moved onto a full one-answer area leaves the area it came from', async () => {
    setup(
      { duplicateResponses: true, responseContainers: twoAreas },
      {
        answers: [
          { value: '<p>A</p>', containerIndex: 0 },
          { value: '<p>B</p>', containerIndex: 1 },
        ],
      },
    );

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: A in drop area left' }));
    fireEvent.click(screen.getByRole('group', { name: 'right' }));

    await waitFor(() =>
      expect(focusedName()).toBe(
        'Moved answer choice A from left drop area to right drop area. To make room for it, answer choice B was removed. Answer choice: A in drop area right',
      ),
    );
    expect(placedIn('left')).toHaveLength(0);
    expect(placedIn('right')).toHaveLength(1);
  });
});
