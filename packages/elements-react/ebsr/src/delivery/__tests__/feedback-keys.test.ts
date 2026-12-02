import { afterEach, describe, expect, it, vi } from 'vitest';
import { interfaceLocaleContext } from '@pie-element/shared-i18n';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { default: Ebsr } = await import('../index.js');
const { EBSR_MULTIPLE_CHOICE_TAG } = await import('../../private-tags.js');

type Host = HTMLElement & { model: object; session: object };

const TAG = 'test-ebsr-feedback-keys';
customElements.define(TAG, Ebsr as unknown as CustomElementConstructor);

/** A stand-in player: answers every interface-locale subscription with `locale`. */
function container(locale?: string, direction: 'ltr' | 'rtl' = 'ltr') {
  const player = document.createElement('div');
  if (locale) {
    player.addEventListener('context-request', (event) => {
      const request = event as Event & { context?: unknown; callback?: (value: unknown) => void; subscribe?: boolean };
      if (request.context !== interfaceLocaleContext || request.subscribe !== true) return;
      request.callback?.({ locale, direction });
    });
  }
  document.body.appendChild(player);
  return player;
}

/** An evaluated part, as the controller sends it, for a learner who picked choice `a`. */
const part = (choice: object, extra: object = {}) => ({
  choiceMode: 'radio',
  choicePrefix: 'letters',
  disabled: true,
  choices: [{ value: 'a', label: 'Red', correct: true, ...choice }],
  ...extra,
});

const mount = (choice: object, { locale, direction, language }: { locale?: string; direction?: 'ltr' | 'rtl'; language?: string } = {}) => {
  const el = document.createElement(TAG) as Host;
  container(locale, direction).appendChild(el);
  el.model = { mode: 'evaluate', partA: part(choice, language ? { language } : {}), partB: part(choice) };
  el.session = { id: '1', element: 'ebsr', value: { partA: { id: 'partA', value: ['a'] }, partB: { id: 'partB', value: ['a'] } } };
  return el;
};

const feedback = (el: Element, key: 'a' | 'b') =>
  el.querySelector(`${EBSR_MULTIPLE_CHOICE_TAG}[data-part="${key}"] [role="alert"]`) as HTMLElement | null;

const KEYED = { feedback: 'Correct', feedbackKey: 'correctFeedback' };

afterEach(() => {
  document.body.innerHTML = '';
});

describe('ebsr default feedback', () => {
  it('renders in the host interface locale in both parts, marked as chrome', async () => {
    const el = mount(KEYED, { locale: 'ar', direction: 'rtl' });

    for (const key of ['a', 'b'] as const) {
      await vi.waitFor(() => expect(feedback(el, key)?.textContent).toBe('صحيح'));
      expect(feedback(el, key)?.getAttribute('lang')).toBe('ar');
      expect(feedback(el, key)?.getAttribute('dir')).toBe('rtl');
    }
  });

  // The declared-language fallback, which ebsr reads from part A when the item sets none.
  it("renders in the item's declared language under a host that sets no locale", async () => {
    const el = mount(KEYED, { language: 'es_ES' });

    await vi.waitFor(() => expect(feedback(el, 'b')?.textContent).toBe('Correcto'));
    expect(feedback(el, 'b')?.getAttribute('lang')).toBe('es');
  });

  it('renders the English a controller older than the key sends, unmarked', async () => {
    const el = mount({ feedback: 'Correct' }, { locale: 'es-MX' });

    await vi.waitFor(() => expect(feedback(el, 'a')?.textContent).toBe('Correct'));
    expect(feedback(el, 'a')?.hasAttribute('lang')).toBe(false);
  });

  it('renders authored feedback unchanged, in the content language', async () => {
    const el = mount({ feedback: '<p>Bien hecho</p>' }, { locale: 'ar' });

    await vi.waitFor(() => expect(feedback(el, 'a')?.textContent).toBe('Bien hecho'));
    expect(feedback(el, 'a')?.hasAttribute('lang')).toBe(false);
  });
});
