import React from 'react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { loadMathLive } from '@pie-lib/math-input-mathlive';

import { Main } from '../main';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));
vi.mock('mathlive', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  MathfieldElement: (await import('./fake-mathlive')).FakeMathfieldElement,
}));

// main.tsx is untyped, so its class declares no props.
const MathTemplated = Main as unknown as React.ComponentType<{
  model: object;
  session: object;
  onSessionChange: () => void;
}>;

const item = (
  <MathTemplated
    model={{
      markup: '<p>{{0}} + 1 = {{1}}</p><p>{{2}} - 1 = 0</p>',
      responses: {
        0: { id: '1', answer: 'x', alternates: {} },
        1: { id: '1', answer: 'x+1', alternates: {} },
        2: { id: '1', answer: '1', alternates: {} },
      },
      env: { mode: 'gather', role: 'student' },
    }}
    session={{ answers: {} }}
    onSessionChange={vi.fn()}
  />
);

/**
 * The tab stops in document order, as the browser has them: a button is one unless it is disabled
 * or taken out of the order with `tabindex="-1"`, as the keypad's icon keys are. MathLive's Tab out
 * of an answer block with no block after it focuses the next of these, so it is the order a
 * keyboard user moves through.
 */
const tabStops = (root: ParentNode) => [
  ...root.querySelectorAll<HTMLElement>('button:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])'),
];

const mountedFields = (container: HTMLElement) =>
  waitFor(() => {
    const found = container.querySelectorAll<HTMLElement>('math-field');

    expect(found).toHaveLength(3);
    return [...found];
  });

const openKeypad = (container: HTMLElement) =>
  waitFor(() => {
    const found = container.querySelector<HTMLElement>('[data-keypad]');

    expect(found).not.toBeNull();
    return found as HTMLElement;
  });

const closedKeypad = (container: HTMLElement) =>
  waitFor(() => expect(container.querySelector('[data-keypad]')).toBeNull());

/** The container that holds a keypad and the response area it belongs to. */
const areaOf = (keypad: Element) => keypad.closest('[role="tooltip"]')?.parentElement as HTMLElement;

/** Time for a keypad that is going to close to have closed: its blur handler runs after focus settles. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

describe('math-templated keypad', () => {
  // Under happy-dom the module above lacks exports MathLive's first-load setup reads, so that load
  // resolves to nothing and the field waiting on it never mounts. Take that load here; every later
  // one returns the module.
  beforeAll(() => loadMathLive(), 10_000);

  // happy-dom has no layout, so every `offsetParent` is null. The field's blur handler walks it up
  // to the keypad to tell focus moving onto a key from focus leaving, and would close the keypad
  // the moment a key took focus. Walk the parents instead.
  const offsetParent = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetParent');

  beforeAll(() => {
    Object.defineProperty(HTMLElement.prototype, 'offsetParent', {
      configurable: true,
      get() {
        return (this as HTMLElement).parentElement;
      },
    });
  });

  afterAll(() => {
    if (offsetParent) {
      Object.defineProperty(HTMLElement.prototype, 'offsetParent', offsetParent);
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, 'offsetParent');
    }
  });

  it.each([0, 1, 2])('is next in the tab order after response area %i', async (index) => {
    const { container } = render(item);
    const fields = await mountedFields(container);

    fields[index].focus();

    const keypad = await openKeypad(container);
    const stops = tabStops(container);
    const keys = tabStops(keypad);
    const lastKey = keys[keys.length - 1];

    expect(keys.length).toBeGreaterThan(0);
    expect(stops).toContain(fields[index]);
    expect(stops).toContain(lastKey);

    // The keypad is inside its own area, not portalled to the page: the container that holds it
    // holds that area's field and no other.
    expect([...areaOf(keypad).querySelectorAll('math-field')]).toEqual([fields[index]]);

    // Tab from the field moves into its keypad...
    expect(stops[stops.indexOf(fields[index]) + 1]).toBe(keys[0]);

    // ...and Tab from the keypad's last key moves on to the next response area, if there is one.
    const next = stops[stops.indexOf(lastKey) + 1];

    if (index < fields.length - 1) {
      expect(next).toBe(fields[index + 1]);
    } else {
      expect(next).toBeUndefined();
    }
  });

  it('puts no keypad before an area, so Shift+Tab goes from it to the area before', async () => {
    const { container } = render(item);
    const fields = await mountedFields(container);

    fields[1].focus();

    await openKeypad(container);

    const stops = tabStops(container);

    expect(container.querySelectorAll('[data-keypad]')).toHaveLength(1);
    expect(stops[stops.indexOf(fields[1]) - 1]).toBe(fields[0]);
  });

  describe('leaving the keys', () => {
    /** Opens the keypad of `field` and gives its first key focus, with the keypad still open. */
    const focusFirstKey = async (container: HTMLElement, field: HTMLElement) => {
      field.focus();

      const keys = tabStops(await openKeypad(container));

      keys[0].focus();
      await settle();

      expect(document.activeElement).toBe(keys[0]);
      expect(container.querySelector('[data-keypad]')).not.toBeNull();

      return keys;
    };

    it('closes the keypad on Escape and returns focus to the field, which does not open it again', async () => {
      const { container } = render(item);
      const fields = await mountedFields(container);
      const keys = await focusFirstKey(container, fields[0]);

      fireEvent.keyDown(keys[0], { key: 'Escape' });

      await closedKeypad(container);
      expect(document.activeElement).toBe(fields[0]);

      // The field's focus opened nothing, now or later.
      await settle();
      expect(container.querySelector('[data-keypad]')).toBeNull();
    });

    it('opens the keypad again when the field takes focus the next time', async () => {
      const { container } = render(item);
      const fields = await mountedFields(container);
      const keys = await focusFirstKey(container, fields[0]);

      fireEvent.keyDown(keys[0], { key: 'Escape' });
      await closedKeypad(container);

      fields[0].blur();
      fields[0].focus();

      await openKeypad(container);
    });

    it('opens the keypad again on a click in the field that Escape left focused', async () => {
      const { container } = render(item);
      const fields = await mountedFields(container);
      const keys = await focusFirstKey(container, fields[0]);

      fireEvent.keyDown(keys[0], { key: 'Escape' });
      await closedKeypad(container);
      await settle();

      fireEvent.pointerDown(fields[0]);

      const keypad = await openKeypad(container);

      expect([...areaOf(keypad).querySelectorAll('math-field')]).toEqual([fields[0]]);
    });

    it('opens no keypad on a click in a field that has no focus', async () => {
      const { container } = render(item);
      const fields = await mountedFields(container);

      // Its own focus opens the keypad, which a click gives it; the pointer alone does not.
      fireEvent.pointerDown(fields[1]);
      await settle();

      expect(container.querySelector('[data-keypad]')).toBeNull();
    });

    it('leaves the keypad open for other keys', async () => {
      const { container } = render(item);
      const fields = await mountedFields(container);
      const keys = await focusFirstKey(container, fields[0]);

      fireEvent.keyDown(keys[0], { key: 'Enter' });
      fireEvent.keyDown(keys[0], { key: 'a' });
      await settle();

      expect(container.querySelector('[data-keypad]')).not.toBeNull();
      expect(document.activeElement).toBe(keys[0]);
    });

    it('closes the keypad when focus leaves its last key for nowhere', async () => {
      const { container } = render(item);
      const fields = await mountedFields(container);
      const keys = await focusFirstKey(container, fields[2]);
      const last = keys[keys.length - 1];

      last.focus();
      await settle();
      expect(container.querySelector('[data-keypad]')).not.toBeNull();

      last.blur();

      await closedKeypad(container);
    });

    it('closes the keypad when focus moves from a key to something else on the page', async () => {
      const { container } = render(
        <>
          {item}
          <button type="button" data-testid="elsewhere">
            elsewhere
          </button>
        </>,
      );
      const fields = await mountedFields(container);

      await focusFirstKey(container, fields[0]);
      (container.querySelector('[data-testid="elsewhere"]') as HTMLElement).focus();

      await closedKeypad(container);
    });

    it('keeps the keypad open while focus moves between its keys and back to its field', async () => {
      const { container } = render(item);
      const fields = await mountedFields(container);
      const keys = await focusFirstKey(container, fields[0]);

      keys[1].focus();
      await settle();
      expect(container.querySelector('[data-keypad]')).not.toBeNull();

      fields[0].focus();
      await settle();
      expect(container.querySelector('[data-keypad]')).not.toBeNull();
    });

    it('moves the keypad to the next area when focus goes from the last key to it', async () => {
      const { container } = render(item);
      const fields = await mountedFields(container);
      const keys = await focusFirstKey(container, fields[0]);
      const nextAreaKeypad = () =>
        [...container.querySelectorAll('[data-keypad]')].filter((keypad) =>
          areaOf(keypad).contains(fields[1]),
        );

      keys[keys.length - 1].focus();
      fields[1].focus();

      // The first area's keypad fades out, so for a moment both are in the page.
      await waitFor(() => expect(container.querySelectorAll('[data-keypad]')).toHaveLength(1), { timeout: 3000 });
      expect(nextAreaKeypad()).toHaveLength(1);

      // The first keypad's blur, judged once focus has settled, leaves the second one open.
      await settle();
      expect(nextAreaKeypad()).toHaveLength(1);
    });
  });
});
