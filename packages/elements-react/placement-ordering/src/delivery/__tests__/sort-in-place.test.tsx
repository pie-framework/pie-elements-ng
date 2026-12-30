import React from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { loadLocale } from '@pie-element/shared-i18n';
import PlacementOrderingComponent from '../placement-ordering';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

type Session = { value?: string[] };

const PlacementOrdering = PlacementOrderingComponent as unknown as React.ComponentType<{
  model: object;
  session: Session;
  onSessionChange: (session: Session) => void;
}>;

const choices = ['C', 'B', 'E', 'A', 'D'].map((label) => ({ id: label.toLowerCase(), label }));

const modelOf = (config: object = {}, extra: object = {}) => ({
  choices,
  config: { orientation: 'vertical', includeTargets: false, ...config },
  env: { mode: 'gather', role: 'student' },
  disabled: false,
  ...extra,
});

const Item = ({ model = modelOf(), onChange }: { model?: object; onChange?: (value?: string[]) => void }) => {
  const [session, setSession] = React.useState<Session>({ value: choices.map((c) => c.id) });

  return (
    <PlacementOrdering
      model={model}
      session={session}
      onSessionChange={(s) => {
        setSession(s);
        onChange?.(s.value);
      }}
    />
  );
};

const buttons = (root: ParentNode) => [...root.querySelectorAll<HTMLElement>('button[data-move]')];
const names = (root: ParentNode) => buttons(root).map((b) => b.getAttribute('aria-label'));
const tile = (root: ParentNode, id: string) => root.querySelector<HTMLElement>(`[data-tile-id$=":choice-${id}"]`);
const order = (root: ParentNode) =>
  [...root.querySelectorAll<HTMLElement>('[data-tile-id]')].map((el) => el.textContent?.trim() ?? '');

// The rules emotion emits for an element's own class, in source order.
const rulesFor = (el: Element) => {
  const classes = [...el.classList].filter((c) => c.startsWith('css-'));
  const css = [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n');
  return css.split('}').filter((r) => classes.some((c) => r.includes(`.${c}`)));
};

beforeAll(() => loadLocale('en-US'));

describe('PlacementOrdering without response areas: move buttons', () => {
  it('gives every object a button each way, but the first none up and the last none down', () => {
    const { container } = render(<Item />);

    expect(names(container)).toEqual([
      'Move C down',
      'Move B up',
      'Move B down',
      'Move E up',
      'Move E down',
      'Move A up',
      'Move A down',
      'Move D up',
    ]);
  });

  it('names the buttons left and right in a horizontal item, in the tab order of how they are drawn: right above left', () => {
    const { container } = render(<Item model={modelOf({ orientation: 'horizontal' })} />);

    expect(names(container).slice(0, 3)).toEqual(['Move C right', 'Move B right', 'Move B left']);
  });

  it('keeps the focus mark of a button inside its half of the strip', () => {
    const { container } = render(<Item />);
    const focus = rulesFor(buttons(container)[0]).filter((r) => r.includes(':focus-visible{'));

    expect(focus.at(-1)).toContain('outline-offset:-2px;');
    expect(focus.at(-1)).toContain('box-shadow:none;');
  });

  it('puts the buttons, not the objects, in the tab order', () => {
    const { container } = render(<Item />);

    expect(container.querySelectorAll('[tabindex]:not(button)')).toHaveLength(0);
    expect(container.querySelectorAll('[aria-describedby]')).toHaveLength(0);
    buttons(container).forEach((b) => expect(b.tabIndex).toBe(0));
  });

  it('moves an object one position when its button is pressed', () => {
    const onChange = vi.fn();
    const { container } = render(<Item onChange={onChange} />);

    fireEvent.click(tile(container, 'a')!.querySelector('[data-move="earlier"]')!);

    expect(onChange).toHaveBeenLastCalledWith(['c', 'b', 'a', 'e', 'd']);
  });

  it('leaves a touch alone, so the browser still sends a click', () => {
    const { container } = render(<Item onChange={vi.fn()} />);

    const onButton = fireEvent.touchStart(tile(container, 'a')!.querySelector('[data-move="earlier"]')!);
    const onTile = fireEvent.touchStart(tile(container, 'a')!);

    // Not default-prevented.
    expect(onButton).toBe(true);
    expect(onTile).toBe(true);
  });

  it.each([
    [false, 'none', 'none'],
    [true, 'auto', ''],
  ])('with disabled=%s sets touch-action %s and user-select "%s" on a tile, so only a draggable one claims the touch', (disabled, touchAction, userSelect) => {
    const { container } = render(<Item model={modelOf({}, { disabled })} />);

    const { style } = tile(container, 'a')!;
    expect(style.touchAction).toBe(touchAction);
    expect(style.userSelect).toBe(userSelect);
  });

  it('keeps focus on the object that moved, so a button can be pressed again', async () => {
    const onChange = vi.fn();
    const { container } = render(<Item onChange={onChange} />);
    const up = () => tile(container, 'a')!.querySelector<HTMLElement>('[data-move="earlier"]');

    for (const expected of [['c', 'b', 'a', 'e', 'd'], ['c', 'a', 'b', 'e', 'd']]) {
      up()!.focus();
      fireEvent.click(up()!);
      await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(expected));
      await waitFor(() => expect(document.activeElement).toBe(up()));
    }
  });

  it('moves focus to the remaining button when the object reaches an end', async () => {
    const { container } = render(<Item />);
    const up = () => tile(container, 'a')!.querySelector<HTMLElement>('[data-move="earlier"]');

    for (let i = 0; i < 3; i++) {
      await waitFor(() => expect(up()).not.toBeNull());
      fireEvent.click(up()!);
      await waitFor(() => expect(document.activeElement).not.toBe(document.body));
    }

    await waitFor(() => expect(order(container)[0]).toContain('A'));
    expect(tile(container, 'a')!.querySelector('[data-move="earlier"]')).toBeNull();
    await waitFor(() =>
      expect(document.activeElement).toBe(tile(container, 'a')!.querySelector('[data-move="later"]')),
    );
  });

  it('says where the object went', async () => {
    const { container } = render(<Item />);

    fireEvent.click(tile(container, 'a')!.querySelector('[data-move="earlier"]')!);

    await waitFor(() =>
      expect(container.querySelector('[aria-live="assertive"]')).toHaveTextContent('Moved A to position 3 of 5.'),
    );
  });

  // A screen reader reads the button that takes focus as it arrives, cutting off a message said before it, and
  // every move takes focus from the button just pressed: an object that reaches an end loses that button, so focus
  // moves to the other one, and one that moves later is re-inserted by React, which blurs its button and focuses it
  // again. So each move is said once focus has settled, and nothing takes focus after it.
  describe('says each move once focus has settled', () => {
    const stops: Array<() => void> = [];

    afterEach(() => stops.splice(0).forEach((stop) => stop()));

    // Every focus change and every message the live region says, in order, each message with what had focus.
    const watch = (container: HTMLElement) => {
      const region = container.querySelector('[aria-live="assertive"]')!;
      const log: string[] = [];
      const name = (el: EventTarget | Element | null) =>
        (el instanceof Element && el.getAttribute('aria-label')) || 'nothing';
      const onFocus = (e: FocusEvent) => log.push(`focus ${name(e.target)}`);
      const observer = new MutationObserver(() => {
        const text = region.textContent?.trim();

        if (text) log.push(`said "${text}" on ${name(document.activeElement)}`);
      });

      observer.observe(region, { childList: true, characterData: true, subtree: true });
      container.addEventListener('focus', onFocus, true);
      stops.push(() => {
        observer.disconnect();
        container.removeEventListener('focus', onFocus, true);
      });

      return { log, said: () => log.filter((line) => line.startsWith('said ')) };
    };

    const press = (container: ParentNode, id: string, side: 'earlier' | 'later') =>
      fireEvent.click(tile(container, id)!.querySelector(`[data-move="${side}"]`)!);

    it('holds back a move later in the list, which React makes by re-inserting the object', async () => {
      const { container } = render(<Item />);
      const { log, said } = watch(container);

      press(container, 'b', 'later'); // B is second of five
      expect(said()).toEqual([]);

      await waitFor(() => expect(said()).toHaveLength(1));
      expect(log.at(-1)).toBe('said "Moved B to position 3 of 5." on Move B down');
    });

    it('holds back a move earlier in the list', async () => {
      const { container } = render(<Item />);
      const { log, said } = watch(container);

      press(container, 'a', 'earlier'); // A is fourth of five
      expect(said()).toEqual([]);

      await waitFor(() => expect(said()).toHaveLength(1));
      expect(log.at(-1)).toBe('said "Moved A to position 3 of 5." on Move A up');
    });

    it('says the move to the last position with focus already on the button that is left', async () => {
      const { container } = render(<Item />);
      const { log, said } = watch(container);

      press(container, 'a', 'later'); // A is fourth of five

      await waitFor(() => expect(said()).toHaveLength(1));
      expect(log.at(-1)).toBe('said "Moved A to position 5 of 5." on Move A up');
    });

    it('says the move to the first position with focus already on the button that is left', async () => {
      const { container } = render(<Item />);
      const { log, said } = watch(container);

      for (const position of [3, 2, 1]) {
        press(container, 'a', 'earlier');
        await waitFor(() => expect(said()).toHaveLength(4 - position));
        expect(log.at(-1)).toBe(
          `said "Moved A to position ${position} of 5." on ${position === 1 ? 'Move A down' : 'Move A up'}`,
        );
      }
    });

    it('does not say a move it was still holding back after a newer one', async () => {
      const { container } = render(<Item />);
      const { said } = watch(container);

      press(container, 'a', 'later'); // to the last position
      press(container, 'a', 'earlier'); // and back, before the first move is said

      // Held back the longer, the first move would be said before the second if it were said at all
      await waitFor(() => expect(said()).toHaveLength(1));
      expect(said()).toEqual(['said "Moved A to position 4 of 5." on Move A up']);
    });
  });

  it('has no buttons when the answer cannot be changed', () => {
    const { container } = render(<Item model={modelOf({}, { disabled: true })} />);

    expect(buttons(container)).toHaveLength(0);
  });

  it('leaves an item with response areas as it was', () => {
    const { container } = render(<Item model={modelOf({ includeTargets: true })} />);

    expect(buttons(container)).toHaveLength(0);
  });
});

describe('DragPreview of a tile with move buttons', () => {
  it('leaves the strips their room, so the label wraps as it does in the tile', async () => {
    const { DragPreview } = await import('../tile');
    const { container, rerender } = render(<DragPreview tile={{ type: 'choice', value: 'A', moveAxis: 'x' }} />);
    const box = () => container.firstElementChild as HTMLElement;

    expect([box().style.paddingLeft, box().style.paddingRight]).toEqual(['24px', '24px']);

    rerender(<DragPreview tile={{ type: 'choice', value: 'A', moveAxis: 'y' }} />);
    expect([box().style.paddingTop, box().style.paddingBottom]).toEqual(['24px', '24px']);

    rerender(<DragPreview tile={{ type: 'choice', value: 'A' }} />);
    expect(box().style.paddingLeft).toBe('');
  });
});
