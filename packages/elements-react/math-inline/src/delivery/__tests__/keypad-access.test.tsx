import React from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/react';

import { Main } from '../main';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));
vi.mock('mathlive', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  MathfieldElement: (await import('./fake-mathlive')).FakeMathfieldElement,
}));

// The first render waits for MathLive's module graph to load.
const LOAD = { timeout: 10_000 };

// Load MathLive before the first field mounts, as on a page that already shows math.
beforeAll(async () => {
  const { loadMathLive } = await import('@pie-lib/math-input-mathlive');
  await loadMathLive();
});

// main.tsx is untyped, so its class declares no props.
const MathInline = Main as unknown as React.ComponentType<{ model: object; session: object; onSessionChange: () => void }>;

const item = (mode: 'gather' | 'evaluate') => (
  <MathInline
    model={{
      disabled: mode === 'evaluate',
      correctness: mode === 'evaluate' ? { correctness: 'incorrect' } : undefined,
      config: {
        id: '1',
        expression: '{{response}} + 1 = {{response}}',
        responseType: 'Advanced Multi',
        responses: [{ id: '1', answer: 'x', alternates: {} }],
        env: { mode, role: 'student' },
      },
    }}
    session={{ answers: { r1: { value: '1' }, r2: { value: '2' } } }}
    onSessionChange={vi.fn()}
  />
);

const instructions = (root: ParentNode) =>
  [...root.querySelectorAll('.sr-only')].filter((el) => el.id.startsWith('math-inline-instructions'));

describe('math-inline keypad', () => {
  it('describes the answer field with the keypad instructions', async () => {
    const { container } = render(item('gather'));

    await waitFor(() => expect(container.querySelector('math-field')).not.toBeNull(), LOAD);
    expect(instructions(container)).toHaveLength(1);
    expect(container.querySelector('math-field')?.getAttribute('aria-describedby')).toEqual(instructions(container)[0].id);
  });

  it('has no keypad instructions in evaluate mode, where there is no field to type into', async () => {
    const { container } = render(item('evaluate'));

    await waitFor(() => expect(container.querySelector('[data-answer-block="r1"]')).not.toBeNull(), LOAD);
    expect(container.querySelector('math-field')).toBeNull();
    expect(instructions(container)).toHaveLength(0);
    expect(container.querySelector('[aria-describedby]')).toBeNull();
  });

  // MathLive takes focus only after the click, so the click itself has to open the keypad.
  it('opens on a click on the answer field, before the field has focus', async () => {
    const { container } = render(item('gather'));

    await waitFor(() => expect(container.querySelector('math-field')).not.toBeNull(), LOAD);
    fireEvent.click(container.querySelector('math-field') as Element);

    await waitFor(() => expect(document.querySelector('[data-keypad]')).not.toBeNull());
  });

  it('opens when the answer field gets focus, as from Tab', async () => {
    const { container } = render(item('gather'));

    await waitFor(() => expect(container.querySelector('math-field')).not.toBeNull(), LOAD);
    (container.querySelector('math-field') as HTMLElement).focus();

    await waitFor(() => expect(document.querySelector('[data-keypad]')).not.toBeNull());
  });

  // MathLive reports a vertical move with nothing beyond the caret as `move-out`.
  const moveOut = (field: Element, direction: string) =>
    field.dispatchEvent(new CustomEvent('move-out', { detail: { direction }, bubbles: true, composed: true }));

  // A key pressed with nothing beyond the caret: MathLive, inside the field, reports `move-out`
  // while it handles the key.
  const pressAtEdge = (field: Element, init: KeyboardEventInit & { key: string }, direction = 'downward') => {
    const report = () => moveOut(field, direction);

    field.addEventListener('keydown', report, { once: true });
    fireEvent.keyDown(field, init);
  };

  // The keypad is moved into from a timeout.
  const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

  const focusedField = async (container: HTMLElement) => {
    await waitFor(() => expect(container.querySelector('math-field')).not.toBeNull(), LOAD);
    const field = container.querySelector('math-field') as HTMLElement;
    field.focus();
    await waitFor(() => expect(document.querySelector('[data-keypad]')).not.toBeNull());

    return field;
  };

  it('closes on Escape, and ArrowDown at the bottom of the field opens it again and moves into it', async () => {
    const { container } = render(item('gather'));
    const field = await focusedField(container);

    fireEvent.keyDown(field, { key: 'Escape' });
    await waitFor(() => expect(document.querySelector('[data-keypad]')).toBeNull());

    pressAtEdge(field, { key: 'ArrowDown' });
    await waitFor(() => expect(document.activeElement?.closest('[data-keypad]')).not.toBeNull());
  });

  it('moves into the open keypad on ArrowDown at the bottom of the field', async () => {
    const { container } = render(item('gather'));
    const field = await focusedField(container);

    pressAtEdge(field, { key: 'ArrowDown' });
    await waitFor(() => expect(document.activeElement?.closest('[data-keypad]')).not.toBeNull());
  });

  // MathLive reports these at the bottom too.
  it('leaves focus in the field on Shift+ArrowDown, or a move down from code, at the bottom', async () => {
    const { container } = render(item('gather'));
    const field = await focusedField(container);

    pressAtEdge(field, { key: 'ArrowDown', shiftKey: true });
    await settle();
    expect(document.activeElement).toBe(field);

    // A `moveDown` command, as a keypad's arrow key runs it: no key is being pressed.
    fireEvent.keyDown(field, { key: 'ArrowDown' });
    moveOut(field, 'downward');
    await settle();
    expect(document.activeElement).toBe(field);
  });

  // Above the bottom, ArrowDown moves the caret down a fraction: MathLive's, not the keypad's.
  it('leaves focus in the field on an ArrowDown that MathLive moves the caret with', async () => {
    const { container } = render(item('gather'));
    const field = await focusedField(container);

    fireEvent.keyDown(field, { key: 'ArrowDown' });
    await settle();

    expect(document.querySelector('[data-keypad]')).not.toBeNull();
    expect(document.activeElement).toBe(field);
  });

  // Escape and `\` put MathLive in LaTeX mode, where ArrowDown would move through suggestions the
  // field does not show.
  it('moves into the keypad on ArrowDown from a field in LaTeX mode', async () => {
    const { container } = render(item('gather'));
    const field = await focusedField(container);

    Object.assign(field, { mode: 'latex' });
    fireEvent.keyDown(field, { key: 'ArrowDown' });

    await waitFor(() => expect(document.activeElement?.closest('[data-keypad]')).not.toBeNull());
  });

  // ArrowDown picks a candidate in an input method's list.
  it('leaves focus in the field on an ArrowDown while composing in LaTeX mode', async () => {
    const { container } = render(item('gather'));
    const field = await focusedField(container);

    Object.assign(field, { mode: 'latex' });
    fireEvent.keyDown(field, { key: 'ArrowDown', isComposing: true });
    fireEvent.keyDown(field, { key: 'ArrowDown', keyCode: 229 });
    await settle();

    expect(document.activeElement).toBe(field);
  });

  it('stays out of the keypad when the caret leaves the top of the field', async () => {
    const { container } = render(item('gather'));
    const field = await focusedField(container);

    pressAtEdge(field, { key: 'ArrowUp' }, 'upward');
    await settle();

    expect(document.activeElement).toBe(field);
  });

  it("does not move into its keypad from another item's field", async () => {
    const { container } = render(item('gather'));
    const field = await focusedField(container);
    const other = document.createElement('math-field');
    document.body.appendChild(other);

    try {
      pressAtEdge(other, { key: 'ArrowDown' });
      await settle();

      expect(document.activeElement).toBe(field);
    } finally {
      other.remove();
    }
  });
});
