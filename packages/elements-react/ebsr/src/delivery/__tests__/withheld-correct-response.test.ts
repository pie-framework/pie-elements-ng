import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PieEnvironment } from '@pie-element/shared-types';
import type { EbsrPart, EbsrSession } from '../../types.js';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { default: Ebsr } = await import('../index.js');
const { EBSR_MULTIPLE_CHOICE_TAG } = await import('../../private-tags.js');
const { model } = await import('../../controller/index.js');

type Host = HTMLElement & { model: object; session: object };

const TAG = 'test-ebsr-withheld-correct-response';
customElements.define(TAG, Ebsr as unknown as CustomElementConstructor);

const part = (): EbsrPart => ({
  choiceMode: 'radio',
  lockChoiceOrder: true,
  choices: [
    { value: 'a', label: 'Red', correct: true },
    { value: 'b', label: 'Blue' },
  ],
});

/** Renders what the controller hands the element for a student who picked the wrong choice in both parts. */
async function evaluate(env: Partial<PieEnvironment>) {
  const session: EbsrSession = {
    id: '1',
    element: 'ebsr',
    value: { partA: { id: 'partA', value: ['b'] }, partB: { id: 'partB', value: ['b'] } },
  };
  const el = document.createElement(TAG) as Host;
  document.body.appendChild(el);
  const question = { id: '1', element: 'ebsr', partA: part(), partB: part() };
  el.model = (await model(question, session, { mode: 'evaluate', role: 'student', ...env })) as object;
  el.session = session;
  return el;
}

const partView = (el: Element, key: 'a' | 'b') => el.querySelector(`${EBSR_MULTIPLE_CHOICE_TAG}[data-part="${key}"]`) as HTMLElement;
const marked = (el: Element, key: 'a' | 'b', value: string) =>
  partView(el, key).querySelector(`input[value="${value}"]`)?.closest('.choice-input')?.querySelector('.correct-fill, .incorrect-fill') != null;
// The toggle's label, which it hides from assistive technology while the toggle is hidden.
const toggleHidden = (el: Element, key: 'a' | 'b') =>
  partView(el, key).querySelector('button[aria-pressed] :not(svg)[aria-hidden]')?.getAttribute('aria-hidden');

afterEach(() => {
  document.body.innerHTML = '';
});

describe('ebsr with the correct response withheld', () => {
  it("marks each part's wrong pick, leaves its correct choice unmarked, and hides its toggle", async () => {
    const el = await evaluate({ revealCorrectResponse: false });

    for (const key of ['a', 'b'] as const) {
      await vi.waitFor(() => expect(marked(el, key, 'b'), key).toBe(true));
      expect(marked(el, key, 'a'), key).toBe(false);
      expect(toggleHidden(el, key), key).toBe('true');
    }
  });

  it("marks each part's missed correct choice and offers its toggle without the field", async () => {
    const el = await evaluate({});

    for (const key of ['a', 'b'] as const) {
      await vi.waitFor(() => expect(marked(el, key, 'a'), key).toBe(true));
      await vi.waitFor(() => expect(toggleHidden(el, key), key).toBe('false'));
    }
  });
});
