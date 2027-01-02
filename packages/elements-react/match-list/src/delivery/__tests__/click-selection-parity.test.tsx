// A screen reader's Enter can reach the page as a click alone, so no keyboard drag starts and an answer
// choice is selected by the click path. That path has to say and do what a keyboard drag does.
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import { Main } from '../main';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

// What the item does, in order: each announcement it asks for and each focus it gives, as `said:` and `focus:`.
const calls: string[] = [];
vi.mock('@pie-lib/drag', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@pie-lib/drag')>();

  return {
    ...actual,
    nextAnnouncement: (message: string) => {
      calls.push(`said:${message}`);
      return actual.nextAnnouncement(message);
    },
  };
});

const MatchList = Main as unknown as React.ComponentType<{
  model: object;
  session: { value: Record<string, unknown> };
  onSessionChange: (session: unknown) => void;
}>;

const model = {
  mode: 'gather',
  config: {
    prompt: 'Match each event to its year.',
    prompts: [
      { id: 1, title: 'Boston Tea Party' },
      { id: 2, title: 'Stamp Act' },
    ],
    answers: [
      { id: 3, title: '1773' },
      { id: 4, title: '1765' },
    ],
  },
};

const setup = (value: Record<string, unknown> = {}) => {
  const onSessionChange = vi.fn();
  const utils = render(<MatchList model={model} session={{ value }} onSessionChange={onSessionChange} />);
  const region = utils.container.querySelector('[role="status"][aria-live="assertive"]') as HTMLElement;
  const said = () => (region.textContent || '').replace(/\u00a0$/, '');

  return { ...utils, onSessionChange, said };
};

// A real key press: a made-up one, as other items send to end their drags, is not the student's.
const pressEscape = (target: EventTarget, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { code: 'Escape', bubbles: true, cancelable: true, ...init });
  Object.defineProperty(event, 'isTrusted', { value: true });
  target.dispatchEvent(event);
};

describe('a choice selected by click', () => {
  it('is cancelled by Escape, which sends the student back to the answer choices (row 9)', () => {
    const { said } = setup();

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: 1773' }));
    act(() => pressEscape(document));

    expect(said()).toBe('Answer choice 1773 is no longer selected. Use TAB to move to an answer choice.');
    // Nothing is selected any more, so an empty drop area is no tab stop.
    expect(screen.queryByRole('button', { name: 'Boston Tea Party' })).not.toBeInTheDocument();
  });

  it('leaves Escape alone while nothing is selected', () => {
    const { said } = setup();

    fireEvent.keyDown(document, { code: 'Escape' });

    expect(said()).toBe('');
  });

  it('says what Enter does when a drop area takes keyboard focus (row 10)', () => {
    const { said } = setup();

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: 1773' }));
    fireEvent.focus(screen.getByRole('button', { name: 'Stamp Act' }));

    expect(said()).toBe(
      'Selected drop area for Object 2 Stamp Act. Press ENTER to move selected answer choice 1773 here or TAB to move to a different drop area.',
    );
  });

  it('stays quiet when a pointer gives a drop area focus, since its click says what it did', () => {
    const { said } = setup();

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: 1773' }));
    const area = screen.getByRole('button', { name: 'Stamp Act' });
    fireEvent.mouseDown(area);
    fireEvent.focus(area);

    expect(said()).toBe('Selected answer choice 1773. Use TAB to choose a drop area.');
  });

  it('makes the pool a tab stop, before its choices, that leaves a pool choice unplaced (rows 12, 18)', () => {
    const { said, onSessionChange } = setup();

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: 1773' }));
    const stop = screen.getByRole('button', {
      name: 'Press ENTER to leave selected answer choice unplaced or TAB to move to a drop area. Selected answer choice: 1773',
    });
    const firstChoice = screen.getByRole('button', { name: 'Answer choice: 1773' });

    expect(stop.compareDocumentPosition(firstChoice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(stop).toHaveAttribute('tabindex', '0');

    fireEvent.keyDown(stop, { code: 'Enter' });

    expect(said()).toBe('Answer choice 1773 is no longer selected. Use TAB to select an answer choice.');
    expect(onSessionChange).not.toHaveBeenCalled();
  });

  it('puts a placed answer back in the pool from the pool stop (rows 11, 17)', async () => {
    const { said, onSessionChange } = setup({ 1: 3 });

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: 1773' }));
    const stop = screen.getByRole('button', {
      name: 'Press ENTER to remove selected answer choice from Object 1 drop area or TAB to move to a different drop area. Selected answer choice: 1773. Object 1: Boston Tea Party',
    });

    fireEvent.keyDown(stop, { code: 'Enter' });

    await waitFor(() =>
      expect(said()).toBe(
        'Removed answer choice 1773 from Object 1 drop area. 0 of 2 drop areas have an answer choice. 2 available answer choices. Use TAB to select an answer choice.',
      ),
    );
    expect(onSessionChange).toHaveBeenCalledWith(expect.objectContaining({ value: {} }));
  });

  it('says what a placement did, not that it was cancelled (rows 13, 14)', async () => {
    const { said } = setup();

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: 1773' }));
    fireEvent.keyDown(screen.getByRole('button', { name: 'Stamp Act' }), { code: 'Enter' });

    await waitFor(() =>
      expect(said()).toBe(
        'Placed answer choice 1773 in drop area for Object 2: Stamp Act. 1 of 2 drop areas have an answer choice. 1 available answer choices. Use TAB to select an answer choice.',
      ),
    );
  });

  it('says what a placement did only once focus has moved to where the choice landed', async () => {
    // A placement re-renders through the host; this one hands the new value straight back.
    let value: Record<string, unknown> = {};
    const view = render(
      <MatchList model={model} session={{ value }} onSessionChange={(next: any) => (value = next.value)} />,
    );
    // The order of the calls, not of the DOM writes: React commits the live region's text after the
    // frame either way, so its mutations cannot tell which came first.
    const focus = vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function (this: HTMLElement) {
      calls.push(`focus:${this.getAttribute('aria-label')}`);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: 1773' }));
    fireEvent.keyDown(screen.getByRole('button', { name: 'Stamp Act' }), { code: 'Enter' });
    calls.length = 0;
    view.rerender(<MatchList model={model} session={{ value }} onSessionChange={vi.fn()} />);

    await waitFor(() => expect(calls.some((call) => call.startsWith('said:Placed'))).toBe(true));
    focus.mockRestore();
    expect(calls.filter((call) => call.startsWith('focus:') || call.startsWith('said:Placed'))).toEqual([
      'focus:Answer choice: 1773',
      expect.stringMatching(/^said:Placed answer choice 1773 in drop area for Object 2/),
    ]);
    expect(screen.getByRole('button', { name: 'Answer choice: 1773' })).toHaveAccessibleDescription(
      /^in drop area for Object 2 Stamp Act\./,
    );
  });

  it('has no pool stop while nothing is selected', () => {
    setup();

    expect(screen.queryByRole('button', { name: /Press ENTER to/ })).not.toBeInTheDocument();
  });
});

describe('a choice selected by click, after review', () => {
  const unplacedStopName =
    'Press ENTER to leave selected answer choice unplaced or TAB to move to a drop area. Selected answer choice: 1773';

  it('takes a click on the pool stop, as a screen reader sends Enter', () => {
    const { said } = setup();

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: 1773' }));
    fireEvent.click(screen.getByRole('button', { name: unplacedStopName }));

    expect(said()).toBe('Answer choice 1773 is no longer selected. Use TAB to select an answer choice.');
    expect(screen.queryByRole('button', { name: unplacedStopName })).not.toBeInTheDocument();
  });

  it('shows the focus of the pool stop on the pool, since the stop itself is invisible', () => {
    setup();

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: 1773' }));
    const stop = screen.getByRole('button', { name: unplacedStopName });
    const pool = stop.parentElement as HTMLElement;

    expect(pool.style.outlineStyle).toBe('');
    fireEvent.focus(stop);
    expect(pool.style.outlineStyle).toBe('solid');
    expect(pool.style.outlineWidth).toBe('2px');
    fireEvent.blur(stop);
    expect(pool.style.outlineStyle).toBe('');
  });

  it('places the selection with Enter on an answer already in a drop area, as its cue says', async () => {
    const { said, onSessionChange } = setup({ 1: 3 });

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: 1765' }));
    fireEvent.keyDown(screen.getByRole('button', { name: 'Answer choice: 1773' }), { code: 'Enter' });

    expect(onSessionChange).toHaveBeenCalledWith(expect.objectContaining({ value: { 1: 4 } }));
    await waitFor(() => expect(said()).toMatch(/^Placed answer choice 1765 in drop area for Object 1: Boston Tea Party\./));
  });

  it('keeps the selection when another item on the page places an answer', () => {
    const a = render(<MatchList model={model} session={{ value: {} }} onSessionChange={vi.fn()} />).container;
    const b = render(<MatchList model={model} session={{ value: {} }} onSessionChange={vi.fn()} />).container;

    fireEvent.click(within(a).getByRole('button', { name: 'Answer choice: 1773' }));
    fireEvent.click(within(b).getByRole('button', { name: 'Answer choice: 1765' }));
    fireEvent.keyDown(within(b).getByRole('button', { name: 'Stamp Act' }), { code: 'Enter' });

    expect(within(a).getByRole('button', { name: unplacedStopName })).toBeInTheDocument();
  });

  it('keeps the selection for an Escape something else handled, or one from outside the item', () => {
    setup();
    const outside = document.body.appendChild(document.createElement('button'));

    const tile = screen.getByRole('button', { name: 'Answer choice: 1773' });
    fireEvent.click(tile);
    // A real key press from inside the item, so only the handled-event guard can keep the selection.
    const handled = new KeyboardEvent('keydown', { code: 'Escape', bubbles: true, cancelable: true });
    Object.defineProperty(handled, 'isTrusted', { value: true });
    handled.preventDefault();
    act(() => {
      tile.dispatchEvent(handled);
    });

    expect(screen.getByRole('button', { name: unplacedStopName })).toBeInTheDocument();

    act(() => pressEscape(outside));

    expect(screen.getByRole('button', { name: unplacedStopName })).toBeInTheDocument();
    outside.remove();
  });

  it('keeps the selection for the made-up Escape another kind of item sends when it places an answer', () => {
    setup();

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: 1773' }));
    // As categorize, placement-ordering and image-cloze-association end a live keyboard drag.
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true, cancelable: true }));
    });

    expect(screen.getByRole('button', { name: unplacedStopName })).toBeInTheDocument();
  });

  it('is cancelled by Escape inside a shadow root', () => {
    const host = document.body.appendChild(document.createElement('div'));
    const container = host.attachShadow({ mode: 'open' }).appendChild(document.createElement('div'));
    render(<MatchList model={model} session={{ value: {} }} onSessionChange={vi.fn()} />, { container });

    const tile = within(container).getByRole('button', { name: 'Answer choice: 1773' });
    fireEvent.click(tile);
    // A browser shows a document listener the host as the target of an Escape pressed inside the shadow
    // root; the event's path still runs through the tile. happy-dom does not retarget, so do it here.
    const path: EventTarget[] = [];
    for (let node: Node | null = tile; node; node = node instanceof ShadowRoot ? node.host : node.parentNode) {
      path.push(node);
    }
    const escape = new KeyboardEvent('keydown', { code: 'Escape', bubbles: true, cancelable: true, composed: true });
    Object.defineProperty(escape, 'isTrusted', { value: true });
    Object.defineProperty(escape, 'composedPath', { value: () => [...path, window] });
    act(() => {
      host.dispatchEvent(escape);
    });

    expect(within(container).queryByRole('button', { name: unplacedStopName })).not.toBeInTheDocument();
    host.remove();
  });

  it('drops the pool focus outline when the focused pool stop leaves with the item turning read-only', () => {
    const { rerender } = setup();

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: 1773' }));
    const stop = screen.getByRole('button', { name: unplacedStopName });
    const pool = stop.parentElement as HTMLElement;
    fireEvent.focus(stop);
    expect(pool.style.outlineStyle).toBe('solid');

    rerender(<MatchList model={{ ...model, mode: 'evaluate' }} session={{ value: {} }} onSessionChange={vi.fn()} />);
    rerender(<MatchList model={model} session={{ value: {} }} onSessionChange={vi.fn()} />);

    expect(pool.style.outlineStyle).toBe('');
  });

  it('cues keyboard focus on a drop area pressed earlier without taking focus from it', async () => {
    const { said } = setup();

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: 1773' }));
    const area = screen.getByRole('button', { name: 'Stamp Act' });
    // A press that gives no focus, as on a tile that already has it, or one that turns into a drag.
    fireEvent.mouseDown(area);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    fireEvent.focus(area);

    expect(said()).toMatch(/^Selected drop area for Object 2 Stamp Act\./);
  });
});

describe('a choice selected by click, after the second review', () => {
  it('keeps a newer selection cue over the result of the placement before it', async () => {
    const { said } = setup();

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: 1773' }));
    fireEvent.keyDown(screen.getByRole('button', { name: 'Stamp Act' }), { code: 'Enter' });
    // A keyboard drag of another choice, within the frames the result waits for (a click this soon is ignored).
    const next = screen.getByRole('button', { name: 'Answer choice: 1765' });
    next.focus();
    fireEvent.keyDown(next, { code: 'Enter' });
    const cue = said();

    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve))));

    expect(cue).toMatch(/^Selected answer choice 1765\./);
    expect(said()).toBe(cue);
    fireEvent.keyDown(document, { code: 'Escape' });
  });

  it('keeps the pool outline when the window loses focus while the pool stop in a shadow root has it', () => {
    const host = document.body.appendChild(document.createElement('div'));
    const container = host.attachShadow({ mode: 'open' }).appendChild(document.createElement('div'));
    render(<MatchList model={model} session={{ value: {} }} onSessionChange={vi.fn()} />, { container });

    fireEvent.click(within(container).getByRole('button', { name: 'Answer choice: 1773' }));
    const stop = within(container).getByRole('button', { name: /^Press ENTER to leave selected answer choice unplaced/ });
    const pool = stop.parentElement as HTMLElement;
    fireEvent.focus(stop);

    // A window losing focus blurs the stop, which stays active in its root; the document sees the host.
    const root = stop.getRootNode() as ShadowRoot;
    const rootActive = vi.spyOn(root, 'activeElement', 'get').mockReturnValue(stop);
    const documentActive = vi.spyOn(document, 'activeElement', 'get').mockReturnValue(host);
    fireEvent.blur(stop);
    rootActive.mockRestore();
    documentActive.mockRestore();

    expect(pool.style.outlineStyle).toBe('solid');
    host.remove();
  });
});

describe('Tab after a click selection', () => {
  const pressTab = (target: Element, init: KeyboardEventInit = {}) =>
    fireEvent.keyDown(target, { key: 'Tab', code: 'Tab', ...init });

  it('moves from the selected choice to the first drop area, as its cue says, and reads it (rows 8, 10)', () => {
    const { said } = setup();
    const choice = screen.getByRole('button', { name: 'Answer choice: 1773' });

    choice.focus();
    fireEvent.click(choice);
    pressTab(choice);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Boston Tea Party' }));
    expect(said()).toMatch(/^Selected drop area for Object 1 Boston Tea Party\./);
  });

  it('reaches the answer placed in the first drop area when that area is filled', () => {
    setup({ 1: 4 });
    const choice = screen.getByRole('button', { name: 'Answer choice: 1773' });

    fireEvent.click(choice);
    pressTab(choice);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Answer choice: 1765' }));
  });

  it('moves from the pool stop to the first drop area, as its name says (row 12)', () => {
    setup();

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: 1773' }));
    pressTab(screen.getByRole('button', { name: /^Press ENTER to leave selected answer choice unplaced/ }));

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Boston Tea Party' }));
  });

  it('leaves Tab alone with nothing selected, and Shift+Tab always', () => {
    setup();
    const choice = screen.getByRole('button', { name: 'Answer choice: 1773' });

    choice.focus();
    expect(pressTab(choice)).toBe(true);
    expect(document.activeElement).toBe(choice);

    fireEvent.click(choice);
    expect(pressTab(choice, { shiftKey: true })).toBe(true);
    expect(document.activeElement).toBe(choice);
  });
});

describe('the answer choices, read in order (row 5)', () => {
  it('give the count, then each choice, then the end of the list', () => {
    const { container } = setup();
    const text = container.textContent || '';

    const count = text.indexOf('2 available answer choices.');
    const first = text.indexOf('1773');
    const last = text.indexOf('1765');
    const end = text.indexOf('End of available answer choices.');

    expect(count).toBeGreaterThan(-1);
    expect(count).toBeLessThan(first);
    expect(last).toBeLessThan(end);
  });
});
