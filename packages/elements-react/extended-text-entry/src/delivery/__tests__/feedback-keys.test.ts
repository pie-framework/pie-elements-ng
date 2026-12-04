import { afterEach, describe, expect, it, vi } from 'vitest';
import { interfaceLocaleContext } from '@pie-element/shared-i18n';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { default: RootExtendedTextEntry } = await import('../index.js');

type Host = HTMLElement & { model: object; session: object };

const TAG = 'test-ete-feedback-keys';
customElements.define(TAG, RootExtendedTextEntry as unknown as CustomElementConstructor);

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

/** Mounts the evaluated view model a controller sends once a response is submitted. */
const mount = (message: object, { locale, language }: { locale?: string; language?: string } = {}) => {
  const el = document.createElement(TAG) as Host;
  container(locale).appendChild(el);
  el.model = { id: '1', disabled: true, language, contentLanguage: 'en-US', ...message };
  el.session = { value: '<p>Rain falls.</p>' };
  return el;
};

const feedback = (el: HTMLElement) => el.querySelector('[role="alert"]') as HTMLElement | null;

const KEYED = { feedback: 'Your answer has been submitted', feedbackKey: 'submittedFeedback' };

afterEach(() => {
  document.body.innerHTML = '';
});

describe('extended-text-entry default feedback', () => {
  it('renders in the host interface locale, marked as chrome inside the content language', async () => {
    const el = mount(KEYED, { locale: 'es-MX' });

    await vi.waitFor(() => expect(feedback(el)?.textContent).toBe('Tu respuesta se ha enviado'));
    expect(feedback(el)?.getAttribute('lang')).toBe('es');
    expect(feedback(el)?.getAttribute('dir')).toBe('ltr');
    expect(el.getAttribute('lang')).toBe('en-US');
  });

  it("renders in the item's declared language under a host that sets no locale", async () => {
    const el = mount(KEYED, { language: 'es_ES' });

    await vi.waitFor(() => expect(feedback(el)?.textContent).toBe('Tu respuesta se ha enviado'));
    expect(feedback(el)?.getAttribute('lang')).toBe('es');
  });

  it('renders in English when neither names a language', async () => {
    const el = mount(KEYED);

    await vi.waitFor(() => expect(feedback(el)?.textContent).toBe('Your answer has been submitted'));
    expect(feedback(el)?.getAttribute('lang')).toBe('en-US');
  });

  it('renders the English a controller older than the key sends, unmarked', async () => {
    const el = mount({ feedback: 'Your answer has been submitted' }, { locale: 'es-MX' });

    await vi.waitFor(() => expect(feedback(el)?.textContent).toBe('Your answer has been submitted'));
    expect(feedback(el)?.hasAttribute('lang')).toBe(false);
  });

  it('renders right to left in an Arabic interface, inside left-to-right content', async () => {
    const el = mount(KEYED, { locale: 'ar' });

    await vi.waitFor(() => expect(feedback(el)?.getAttribute('lang')).toBe('ar'));
    expect(feedback(el)?.textContent).not.toBe('Your answer has been submitted');
    expect(feedback(el)?.getAttribute('dir')).toBe('rtl');
    expect(el.getAttribute('dir')).toBe('ltr');
  });

  it('marks the English it serves as English under a locale no catalog ships', async () => {
    const el = mount(KEYED, { locale: 'de-DE' });

    await vi.waitFor(() => expect(feedback(el)?.textContent).toBe('Your answer has been submitted'));
    expect(feedback(el)?.getAttribute('lang')).toBe('en-US');
  });

  it('renders authored feedback unchanged, in the content language', async () => {
    const el = mount({ feedback: '<p>Gracias por escribir</p>' }, { locale: 'ar' });

    await vi.waitFor(() => expect(feedback(el)?.textContent).toBe('Gracias por escribir'));
    expect(feedback(el)?.hasAttribute('lang')).toBe(false);
    expect(feedback(el)?.hasAttribute('dir')).toBe(false);
  });
});
