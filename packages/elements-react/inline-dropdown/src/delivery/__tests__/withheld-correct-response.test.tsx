import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import type { PieEnvironment } from '@pie-element/shared-types';
import type { InlineDropdownModel, InlineDropdownSession } from '../../types.js';

const DropDown = vi.hoisted(() => vi.fn((_props: { showCorrectAnswer?: boolean }) => null));

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));
vi.mock('@pie-lib/mask-markup', () => ({ InlineDropdown: DropDown }));

const { default: InlineDropdownComponent } = await import('../inline-dropdown');
const { default: RootInlineDropdown } = await import('../index.js');
const { model } = await import('../../controller/index.js');

// inline-dropdown.tsx is untyped, so its class declares no props.
const InlineDropdown = InlineDropdownComponent as unknown as React.ComponentType<Record<string, unknown>>;

type Host = HTMLElement & { model: object; session: object };

const TAG = 'test-inline-dropdown-withheld-correct-response';
if (!customElements.get(TAG)) {
  customElements.define(TAG, RootInlineDropdown as unknown as CustomElementConstructor);
}

const evaluate = {
  model: {},
  mode: 'evaluate',
  markup: '',
  choices: { 0: [{ value: 'a', label: 'cow' }] },
  feedback: { 0: 'incorrect' },
  onChange: vi.fn(),
};
// The toggle's label, which it hides from assistive technology while the toggle is hidden.
const toggleHidden = (container: Element) =>
  container.querySelector('button[aria-pressed] :not(svg)[aria-hidden]')?.getAttribute('aria-hidden');
/** Whether the dropdowns were last told to show the correct answer. */
const showsCorrectAnswer = () => DropDown.mock.lastCall?.[0].showCorrectAnswer;

afterEach(() => {
  document.body.innerHTML = '';
});

describe('inline-dropdown Show correct answer toggle', () => {
  it('offers it in evaluate mode', async () => {
    const { container } = render(<InlineDropdown {...evaluate} />);

    await vi.waitFor(() => expect(toggleHidden(container)).toBe('false'));
  });

  it('hides it when the controller withholds the correct response', () => {
    const { container } = render(<InlineDropdown {...evaluate} showToggle={false} />);

    expect(toggleHidden(container)).toBe('true');
  });

  it('stops showing the correct answer when a withheld model follows one with the toggle on', () => {
    const { container, rerender } = render(<InlineDropdown {...evaluate} />);

    fireEvent.click(container.querySelector('button[aria-pressed]') as Element);
    expect(showsCorrectAnswer()).toBe(true);

    rerender(<InlineDropdown {...evaluate} showToggle={false} />);
    expect(toggleHidden(container)).toBe('true');
    expect(showsCorrectAnswer()).toBe(false);
  });
});

describe('inline-dropdown element with the correct response withheld', () => {
  const question: InlineDropdownModel = {
    id: '1',
    element: 'inline-dropdown',
    markup: '<p>The {{0}} jumped over the moon.</p>',
    lockChoiceOrder: true,
    choices: { 0: [{ label: 'cow', value: 'a', correct: true }, { label: 'dog', value: 'b' }] },
  };
  const session: InlineDropdownSession = { id: '1', value: { 0: 'b' } };

  /** Renders what the controller hands the element for a student whose pick is wrong. */
  async function mount(env: Partial<PieEnvironment>) {
    const el = document.createElement(TAG) as Host;
    document.body.appendChild(el);
    el.model = await model(question, session, { mode: 'evaluate', role: 'student', ...env });
    el.session = session;
    await vi.waitFor(() => expect(toggleHidden(el)).toBeDefined());
    return el;
  }

  it('offers the toggle without the field', async () => {
    const el = await mount({});

    await vi.waitFor(() => expect(toggleHidden(el)).toBe('false'));
  });

  it('hides the toggle with the field false', async () => {
    const el = await mount({ revealCorrectResponse: false });

    expect(toggleHidden(el)).toBe('true');
  });
});
