import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import type { PieEnvironment } from '@pie-element/shared-types';
import type { ExplicitConstructedResponseModel, ExplicitConstructedResponseSession } from '../../types.js';

const ConstructedResponse = vi.hoisted(() => vi.fn((_props: { showCorrectAnswer?: boolean }) => null));

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));
vi.mock('@pie-lib/mask-markup', () => ({ ConstructedResponse }));

const { default: MainComponent } = await import('../main');
const { default: ExplicitConstructedResponse } = await import('../index.js');
const { model } = await import('../../controller/index.js');

// main.tsx is untyped, so its class declares no props.
const Main = MainComponent as unknown as React.ComponentType<Record<string, unknown>>;

type Host = HTMLElement & { model: object; session: object };

const TAG = 'test-ecr-withheld-correct-response';
if (!customElements.get(TAG)) {
  customElements.define(TAG, ExplicitConstructedResponse as unknown as CustomElementConstructor);
}

const evaluate = { model: {}, mode: 'evaluate', markup: '', choices: {}, onChange: vi.fn(), feedback: { 0: 'incorrect' } };
const toggle = (container: Element) => container.querySelector('button[aria-pressed]');
/** Whether the blanks were last told to show the correct answer. */
const showsCorrectAnswer = () => ConstructedResponse.mock.lastCall?.[0].showCorrectAnswer;

afterEach(() => {
  document.body.innerHTML = '';
});

describe('explicit-constructed-response Show correct answer toggle', () => {
  it('offers it in evaluate mode', () => {
    const { container } = render(<Main {...evaluate} />);

    expect(toggle(container)).not.toBeNull();
  });

  it('renders none when the controller withholds the correct response', () => {
    const { container } = render(<Main {...evaluate} showToggle={false} />);

    expect(toggle(container)).toBeNull();
  });

  it('stops showing the correct answer when a withheld model follows one with the toggle on', () => {
    const { container, rerender } = render(<Main {...evaluate} />);

    fireEvent.click(toggle(container) as Element);
    expect(showsCorrectAnswer()).toBe(true);

    rerender(<Main {...evaluate} showToggle={false} />);
    expect(toggle(container)).toBeNull();
    expect(showsCorrectAnswer()).toBe(false);
  });
});

describe('explicit-constructed-response element with the correct response withheld', () => {
  const question: ExplicitConstructedResponseModel = {
    id: '1',
    element: 'explicit-constructed-response',
    markup: '<p>{{0}} is the capital of France.</p>',
    choices: { 0: [{ label: 'Paris', value: '0' }] },
  };
  const session: ExplicitConstructedResponseSession = { id: '1', value: { 0: 'Lyon' } };

  /** Renders what the controller hands the element for a student whose blank is wrong. */
  async function mount(env: Partial<PieEnvironment>) {
    ConstructedResponse.mockClear();
    const el = document.createElement(TAG) as Host;
    document.body.appendChild(el);
    el.model = await model(question, session, { mode: 'evaluate', role: 'student', ...env });
    el.session = session;
    // The blanks render after the toggle's place, so once they have, the toggle has too if it shows.
    await vi.waitFor(() => expect(ConstructedResponse).toHaveBeenCalled());
    return el;
  }

  it('offers the toggle without the field', async () => {
    const el = await mount({});

    expect(toggle(el)).not.toBeNull();
  });

  it('offers no toggle with the field false', async () => {
    const el = await mount({ revealCorrectResponse: false });

    expect(toggle(el)).toBeNull();
  });
});
