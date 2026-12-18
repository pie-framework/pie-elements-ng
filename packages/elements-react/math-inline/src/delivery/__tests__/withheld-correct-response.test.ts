import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));
vi.mock('mathlive', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  MathfieldElement: (await import('./fake-mathlive')).FakeMathfieldElement,
}));

beforeAll(async () => {
  const { loadMathLive } = await import('@pie-lib/math-input-mathlive');
  await loadMathLive();
});

const { default: MathInline } = await import('../index.js');

type Host = HTMLElement & { model: object; session: object };

const TAG = 'test-math-inline-withheld-correct-response';
customElements.define(TAG, MathInline as unknown as CustomElementConstructor);

// The first render waits for MathLive's module graph to load.
const LOAD = { timeout: 10_000 };

const INCORRECT = { correctness: 'incorrect', score: '0%', correct: false };
const RESPONSES = [{ id: '1', answer: '2', validation: 'literal' }];

type ResponseType = 'Simple' | 'Advanced Multi';

/** An evaluated view model for a student whose answer, 3, is wrong. */
const viewModel = (responseType: ResponseType, message: object) => ({
  contentLanguage: 'en-US',
  disabled: true,
  view: false,
  correctness: INCORRECT,
  ...message,
  config: {
    id: '1',
    expression: '{{response}}',
    responseType,
    env: { mode: 'evaluate', role: 'student' },
    ...(message as { config?: object }).config,
  },
});

const mount = (responseType: ResponseType, message: object) => {
  const el = document.createElement(TAG) as Host;
  document.body.appendChild(el);
  el.model = viewModel(responseType, message);
  el.session = responseType === 'Simple' ? { response: '3' } : { answers: { r1: { value: '3' } }, completeAnswer: '3' };
  return el;
};

const WITHHELD = { showToggle: false, config: { responses: [] } };
const REVEALED = { config: { responses: RESPONSES } };

/** The correctness colour the response area's styles give its border, if any. */
const border = (el: HTMLElement) => {
  const css = [...document.querySelectorAll('style')].map((style) => style.textContent).join('\n');
  for (const node of el.querySelectorAll('[class]')) {
    for (const name of node.classList) {
      for (const [, rule] of css.matchAll(new RegExp(`\\.${name}[^{]*\\{([^}]*)\\}`, 'g'))) {
        const colour = rule.match(/border:2px solid var\(--pie-(correct|incorrect),/)?.[1];
        if (colour) return colour;
      }
    }
  }
  return undefined;
};

const rendered = (el: HTMLElement) => vi.waitFor(() => expect(el.querySelector('.ML__latex, [data-answer-block]')).not.toBeNull(), LOAD);

/**
 * Points at the response, which opens the tooltip an evaluated view shows, with the toggle, and gives
 * it time to: a pointer that comes again sooner restarts its delay.
 */
const hover = async (el: HTMLElement) => {
  el.querySelector('[data-answer-block]')?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 300));
};
const toggle = (el: HTMLElement) => el.querySelector<HTMLElement>('button[aria-pressed]');
/** Hovers until the tooltip shows the toggle. */
const hoverForToggle = (el: HTMLElement) =>
  vi.waitFor(async () => {
    await hover(el);
    const button = toggle(el);
    expect(button).not.toBeNull();
    return button as HTMLElement;
  }, LOAD);

afterEach(() => {
  document.body.innerHTML = '';
});

describe('math-inline with the correct response withheld', { timeout: 15_000 }, () => {
  it.each(['Simple', 'Advanced Multi'] as const)('marks a wrong %s response without the responses', async (type) => {
    const el = mount(type, WITHHELD);

    await rendered(el);
    await vi.waitFor(() => expect(border(el)).toBe('incorrect'));
  });

  it('offers no toggle in the tooltip it opens', async () => {
    const el = mount('Advanced Multi', { ...WITHHELD, feedback: 'Not quite' });

    await rendered(el);
    // The tooltip has opened once it shows the feedback, and the toggle would sit above it.
    await vi.waitFor(async () => {
      await hover(el);
      expect(el.textContent).toContain('Not quite');
    }, LOAD);
    expect(toggle(el)).toBeNull();
  });

  it('marks the answer and offers the toggle when the responses come', async () => {
    const el = mount('Advanced Multi', REVEALED);

    await rendered(el);
    await vi.waitFor(() => expect(border(el)).toBe('incorrect'));
    await hoverForToggle(el);
  });

  it('stops showing the correct answer when a withheld model follows one with the toggle on', async () => {
    const el = mount('Advanced Multi', REVEALED);

    await rendered(el);
    (await hoverForToggle(el)).click();
    // The correct answer shown is marked correct.
    await vi.waitFor(() => expect(border(el)).toBe('correct'));

    el.model = viewModel('Advanced Multi', WITHHELD);
    await vi.waitFor(() => expect(border(el)).toBe('incorrect'));
  });

  it('leaves an answer unmarked, as before, when a controller sends no responses and says nothing', async () => {
    const el = mount('Simple', { config: { responses: [] } });

    await rendered(el);
    expect(border(el)).toBeUndefined();
  });
});
