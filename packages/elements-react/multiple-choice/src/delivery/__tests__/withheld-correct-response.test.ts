import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PieEnvironment } from '@pie-element/shared-types';
import type { MultipleChoiceModel, MultipleChoiceSession } from '../../types.js';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { default: MultipleChoice } = await import('../index.js');
const { model } = await import('../../controller/index.js');

type Host = HTMLElement & { model: object; session: object };

const TAG = 'test-mc-withheld-correct-response';
if (!customElements.get(TAG)) {
  customElements.define(TAG, MultipleChoice as unknown as CustomElementConstructor);
}

const question: MultipleChoiceModel = {
  id: '1',
  element: 'multiple-choice',
  choiceMode: 'radio',
  lockChoiceOrder: true,
  prompt: '<p>Which planet is the largest?</p>',
  choices: [
    { value: 'mercury', label: 'Mercury' },
    { value: 'jupiter', label: 'Jupiter', correct: true },
    { value: 'mars', label: 'Mars' },
  ],
};

/** Renders what the controller hands the element for a student who picked Mars. */
async function evaluate(env: Partial<PieEnvironment>) {
  const session: MultipleChoiceSession = { id: '1', value: ['mars'] };
  const el = document.createElement(TAG) as Host;
  document.body.appendChild(el);
  el.model = await model(question, session, { mode: 'evaluate', role: 'student', ...env });
  el.session = session;
  await vi.waitFor(() => expect(el.querySelectorAll('.choice-input')).toHaveLength(3));
  return el;
}

const row = (el: HTMLElement, value: string) =>
  el.querySelector(`input[value="${value}"]`)?.closest('.choice-input') as HTMLElement;
const marked = (el: HTMLElement, value: string) =>
  row(el, value).querySelector('.correct-fill, .incorrect-fill') !== null;
// The toggle's label, which it hides from assistive technology while the toggle is hidden.
const toggleLabel = (el: HTMLElement) => el.querySelector('button[aria-pressed] :not(svg)[aria-hidden]') as HTMLElement;

afterEach(() => {
  document.body.innerHTML = '';
});

describe('multiple-choice with the correct response withheld', () => {
  it("marks the student's wrong pick, leaves the missed correct choice unmarked, and hides the toggle", async () => {
    const el = await evaluate({ revealCorrectResponse: false });

    expect(marked(el, 'mars')).toBe(true);
    expect(marked(el, 'jupiter')).toBe(false);
    expect(marked(el, 'mercury')).toBe(false);
    expect(toggleLabel(el).getAttribute('aria-hidden')).toBe('true');
  });

  it('marks the missed correct choice and offers the toggle without the field', async () => {
    const el = await evaluate({});

    expect(marked(el, 'mars')).toBe(true);
    expect(marked(el, 'jupiter')).toBe(true);
    await vi.waitFor(() => expect(toggleLabel(el).getAttribute('aria-hidden')).toBe('false'));
  });
});
