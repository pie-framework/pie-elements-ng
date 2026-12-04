import { afterEach, describe, expect, it, vi } from 'vitest';
import { interfaceLocaleContext } from '@pie-element/shared-i18n';

import MultipleChoice from '../index';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

type Host = HTMLElement & { model: object; session: object };

customElements.define('test-mc-feedback-keys', MultipleChoice as unknown as CustomElementConstructor);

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

/** Mounts the evaluated view a controller sends for a learner who picked the correct choice. */
const mount = (choice: object, { locale, language }: { locale?: string; language?: string } = {}) => {
  const el = document.createElement('test-mc-feedback-keys') as Host;
  container(locale).appendChild(el);
  el.model = {
    mode: 'evaluate',
    disabled: true,
    choiceMode: 'radio',
    choices: [{ value: 'a', label: 'A', correct: true, ...choice }],
    language,
    contentLanguage: 'en-US',
  };
  el.session = { value: ['a'] };
  return el;
};

const feedback = (el: HTMLElement) => el.querySelector('[role="alert"]') as HTMLElement | null;

const KEYED = { feedback: 'Correct', feedbackKey: 'correctFeedback' };

afterEach(() => {
  document.body.innerHTML = '';
});

describe('multiple-choice default feedback', () => {
  it('renders in the host interface locale, marked as chrome inside the content language', async () => {
    const el = mount(KEYED, { locale: 'es-MX' });

    await vi.waitFor(() => expect(feedback(el)?.textContent).toBe('Correcto'));
    expect(feedback(el)?.getAttribute('lang')).toBe('es');
    expect(feedback(el)?.getAttribute('dir')).toBe('ltr');
    expect(el.getAttribute('lang')).toBe('en-US');
  });

  it("renders in the item's declared language under a host that sets no locale", async () => {
    const el = mount(KEYED, { language: 'es_ES' });

    await vi.waitFor(() => expect(feedback(el)?.textContent).toBe('Correcto'));
    expect(feedback(el)?.getAttribute('lang')).toBe('es');
  });

  it('renders in English when neither names a language', async () => {
    const el = mount(KEYED);

    await vi.waitFor(() => expect(feedback(el)?.textContent).toBe('Correct'));
    expect(feedback(el)?.getAttribute('lang')).toBe('en-US');
  });

  it('renders the English a controller older than the key sends, unmarked', async () => {
    const el = mount({ feedback: 'Correct' }, { locale: 'es-MX' });

    await vi.waitFor(() => expect(feedback(el)?.textContent).toBe('Correct'));
    expect(feedback(el)?.hasAttribute('lang')).toBe(false);
  });

  it('renders authored feedback unchanged, in the content language', async () => {
    const el = mount({ feedback: '<p>Bien hecho</p>' }, { locale: 'ar' });

    await vi.waitFor(() => expect(feedback(el)?.textContent).toBe('Bien hecho'));
    expect(feedback(el)?.hasAttribute('lang')).toBe(false);
    expect(feedback(el)?.hasAttribute('dir')).toBe(false);
  });

  it('renders right to left in an Arabic interface, inside left-to-right content', async () => {
    const el = mount(KEYED, { locale: 'ar' });

    await vi.waitFor(() => expect(feedback(el)?.textContent).toBe('صحيح'));
    expect(feedback(el)?.getAttribute('lang')).toBe('ar');
    expect(feedback(el)?.getAttribute('dir')).toBe('rtl');
    expect(el.getAttribute('dir')).toBe('ltr');
  });

  it("renders right to left for an Arabic-declaring item under a host that sets no locale", async () => {
    const el = mount(KEYED, { language: 'ar' });

    await vi.waitFor(() => expect(feedback(el)?.textContent).toBe('صحيح'));
    expect(feedback(el)?.getAttribute('dir')).toBe('rtl');
  });

  it('renders the incorrect key for an incorrect choice', async () => {
    const el = mount({ correct: false, feedback: 'Incorrect', feedbackKey: 'incorrectFeedback' }, { locale: 'es-MX' });

    await vi.waitFor(() => expect(feedback(el)?.textContent).toBe('Incorrecto'));
  });

  it('marks the English it serves as English under a locale no catalog ships', async () => {
    const el = mount(KEYED, { locale: 'de-DE' });

    await vi.waitFor(() => expect(feedback(el)?.textContent).toBe('Correct'));
    // Marked as what it is, not as the requested `de`, so a screen reader reads it as English.
    expect(feedback(el)?.getAttribute('lang')).toBe('en-US');
    expect(feedback(el)?.getAttribute('dir')).toBe('ltr');
  });

  it('follows the interface locale when the player changes it', async () => {
    const subscribers: Array<(value: unknown) => void> = [];
    const player = document.createElement('div');
    player.addEventListener('context-request', (event) => {
      const request = event as Event & { context?: unknown; callback?: (value: unknown) => void; subscribe?: boolean };
      if (request.context !== interfaceLocaleContext || request.subscribe !== true || !request.callback) return;
      subscribers.push(request.callback);
      request.callback({ locale: 'es-MX', direction: 'ltr' });
    });
    document.body.appendChild(player);
    const el = document.createElement('test-mc-feedback-keys') as Host;
    player.appendChild(el);
    el.model = { mode: 'evaluate', disabled: true, choiceMode: 'radio', choices: [{ value: 'a', label: 'A', correct: true, ...KEYED }] };
    el.session = { value: ['a'] };
    await vi.waitFor(() => expect(feedback(el)?.textContent).toBe('Correcto'));

    subscribers.forEach((callback) => callback({ locale: 'ar', direction: 'rtl' }));
    await vi.waitFor(() => expect(feedback(el)?.textContent).toBe('صحيح'));
    expect(feedback(el)?.getAttribute('dir')).toBe('rtl');
  });
});
