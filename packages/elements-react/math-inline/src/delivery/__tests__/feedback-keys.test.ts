import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { interfaceLocaleContext } from '@pie-element/shared-i18n';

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

const TAG = 'test-math-inline-feedback-keys';
customElements.define(TAG, MathInline as unknown as CustomElementConstructor);

// The first render waits for MathLive's module graph to load.
const LOAD = { timeout: 10_000 };

/** A stand-in player: answers the element's interface-locale subscription with `locale`. */
function container(locale?: string) {
  const player = document.createElement('div');
  if (locale) {
    player.addEventListener('context-request', (event) => {
      const request = event as Event & { context?: unknown; callback?: (value: unknown) => void; subscribe?: boolean };
      if (request.context !== interfaceLocaleContext || request.subscribe !== true) return;
      request.callback?.({ locale, direction: 'ltr' });
    });
  }
  document.body.appendChild(player);
  return player;
}

/** Mounts the evaluated view model a controller sends for a correct response. */
const mount = (message: object, { locale, language }: { locale?: string; language?: string } = {}) => {
  const el = document.createElement(TAG) as Host;
  container(locale).appendChild(el);
  el.model = {
    language,
    contentLanguage: 'en-US',
    disabled: true,
    view: false,
    correctness: { correctness: 'correct', score: '100%' },
    ...message,
    config: {
      id: '1',
      expression: '{{response}}',
      responseType: 'Advanced Multi',
      responses: [],
      env: { mode: 'evaluate', role: 'student' },
    },
  };
  el.session = {};
  return el;
};

/**
 * The feedback, which an evaluated view shows in the tooltip a pointer over the response opens:
 * hovered once the response renders, since each hover restarts the tooltip's enter delay.
 */
const feedback = async (el: HTMLElement) => {
  await vi.waitFor(() => expect(el.querySelector('[data-answer-block]')).not.toBeNull(), LOAD);
  el.querySelector('[data-answer-block]')?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
  await vi.waitFor(() => expect(el.querySelector('[role="alert"]')).not.toBeNull(), LOAD);
  return el.querySelector('[role="alert"]') as HTMLElement;
};

const KEYED = { feedback: 'Correct', feedbackKey: 'correctFeedback' };

afterEach(() => {
  document.body.innerHTML = '';
});

describe('math-inline default feedback', { timeout: 15_000 }, () => {
  it('renders in the host interface locale, marked as chrome inside the content language', async () => {
    const el = mount(KEYED, { locale: 'es-MX' });

    const alert = await feedback(el);
    expect(alert.textContent).toBe('Correcto');
    expect(alert.getAttribute('lang')).toBe('es');
    expect(alert.getAttribute('dir')).toBe('ltr');
    expect(el.getAttribute('lang')).toBe('en-US');
  });

  it("renders in the item's declared language under a host that sets no locale", async () => {
    const el = mount(KEYED, { language: 'es_ES' });

    const alert = await feedback(el);
    expect(alert.textContent).toBe('Correcto');
    expect(alert.getAttribute('lang')).toBe('es');
  });

  it('renders in English when neither names a language', async () => {
    const el = mount(KEYED);

    const alert = await feedback(el);
    expect(alert.textContent).toBe('Correct');
    expect(alert.getAttribute('lang')).toBe('en-US');
  });

  it('renders the English a controller older than the key sends, unmarked', async () => {
    const el = mount({ feedback: 'Correct' }, { locale: 'es-MX' });

    const alert = await feedback(el);
    expect(alert.textContent).toBe('Correct');
    expect(alert.hasAttribute('lang')).toBe(false);
  });

  it('renders the partial and incorrect keys in the chrome language', async () => {
    const partial = mount({ feedback: 'Nearly', feedbackKey: 'partialFeedback' }, { locale: 'es-MX' });
    expect((await feedback(partial)).textContent).toBe('Casi');
    document.body.innerHTML = '';

    const incorrect = mount({ feedback: 'Incorrect', feedbackKey: 'incorrectFeedback' }, { locale: 'es-MX' });
    expect((await feedback(incorrect)).textContent).toBe('Incorrecto');
  });

  it('renders right to left in an Arabic interface, inside left-to-right content', async () => {
    const el = mount(KEYED, { locale: 'ar' });

    const alert = await feedback(el);
    expect(alert.textContent).toBe('صحيح');
    expect(alert.getAttribute('dir')).toBe('rtl');
    expect(el.getAttribute('dir')).toBe('ltr');
  });

  it('renders authored feedback unchanged, in the content language', async () => {
    const el = mount({ feedback: '<p>Muy bien</p>' }, { locale: 'ar' });

    const alert = await feedback(el);
    expect(alert.textContent).toBe('Muy bien');
    expect(alert.hasAttribute('lang')).toBe(false);
    expect(alert.hasAttribute('dir')).toBe(false);
  });
});
