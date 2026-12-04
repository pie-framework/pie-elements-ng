import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { interfaceLocaleContext } from '@pie-element/shared-i18n';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));
vi.mock('mathlive', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  MathfieldElement: (await import('../../delivery/__tests__/fake-mathlive')).FakeMathfieldElement,
}));

beforeAll(async () => {
  const { loadMathLive } = await import('@pie-lib/math-input-mathlive');
  await loadMathLive();
});

const { default: Print } = await import('../index.js');

type Host = HTMLElement & { model: object; options: object };

const TAG = 'test-math-inline-print-languages';
customElements.define(TAG, Print as unknown as CustomElementConstructor);

// The first render can wait for a lazily loaded module graph.
const LOAD = { timeout: 10_000 };

/** A stand-in player, answering the interface-locale subscription when given a locale. */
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

const MODEL = { responseType: 'Advanced Multi', expression: '{{response}} + 1 = 2', responses: [{ id: '1', answer: '1' }] };

const mount = ({ language, envLocale, locale, direction }: { language?: string; envLocale?: string; locale?: string; direction?: 'ltr' | 'rtl' } = {}) => {
  const el = document.createElement(TAG) as Host;
  container(locale, direction).appendChild(el);
  el.options = { role: 'student', ...(envLocale ? { env: { locale: envLocale } } : {}) };
  el.model = { ...{ responseType: 'Advanced Multi', expression: '{{response}} + 1 = 2', responses: [{ id: '1', answer: '1' }] }, ...(language ? { language } : {}) };
  return el;
};

/** The chrome label the host's `aria-labelledby` names its region with. */
const regionLabel = (el: HTMLElement) => {
  const id = el.getAttribute('aria-labelledby');
  return id ? (el.querySelector(`[id="${id}"]`) as HTMLElement | null) : null;
};

afterEach(() => {
  document.body.innerHTML = '';
});

// Print stamps what delivery stamps: the host carries the content language (the declared one, else
// `env.locale`), and the region's name is a chrome label in the chrome language (the interface
// locale, else the declared one), referenced from the host rather than an `aria-label` on it.
describe('math-inline print languages', { timeout: 15_000 }, () => {
  it('stamps a declared language on the host, and names the region in it', async () => {
    const el = mount({ language: 'es_ES' });

    await vi.waitFor(() => expect(regionLabel(el)?.textContent).toBe('Pregunta de respuesta matemática'), LOAD);
    expect(el.getAttribute('lang')).toBe('es-ES');
    expect(el.getAttribute('dir')).toBe('ltr');
    expect(el.getAttribute('role')).toBe('region');
    expect(el.hasAttribute('aria-label')).toBe(false);
    expect(regionLabel(el)?.getAttribute('lang')).toBe('es');
    expect(regionLabel(el)?.getAttribute('dir')).toBe('ltr');
  });

  it("stamps env.locale on the host of an item that declares none, and keeps the chrome English", async () => {
    const el = mount({ envLocale: 'ar' });

    await vi.waitFor(() => expect(regionLabel(el)?.textContent).toBe('Math Response Question'), LOAD);
    expect(el.getAttribute('lang')).toBe('ar');
    expect(el.getAttribute('dir')).toBe('rtl');
    expect(regionLabel(el)?.getAttribute('lang')).toBe('en-US');
    expect(regionLabel(el)?.getAttribute('dir')).toBe('ltr');
  });

  it('stamps nothing on the host when neither names a language', async () => {
    const el = mount();

    await vi.waitFor(() => expect(regionLabel(el)?.textContent).toBe('Math Response Question'), LOAD);
    expect(el.hasAttribute('lang')).toBe(false);
    expect(el.hasAttribute('dir')).toBe(false);
    expect(regionLabel(el)?.getAttribute('lang')).toBe('en-US');
    expect(regionLabel(el)?.getAttribute('dir')).toBe('ltr');
  });

  it('names the region in a host interface locale, keeping the content language on the host', async () => {
    const el = mount({ language: 'es_ES', locale: 'ar', direction: 'rtl' });

    await vi.waitFor(() => expect(regionLabel(el)?.textContent).toBe('سؤال الإجابة الرياضية'), LOAD);
    expect(regionLabel(el)?.getAttribute('lang')).toBe('ar');
    expect(regionLabel(el)?.getAttribute('dir')).toBe('rtl');
    expect(el.getAttribute('lang')).toBe('es-ES');
    expect(el.getAttribute('dir')).toBe('ltr');
  });
  it('keeps a lang the page put on the host when nothing names a language', async () => {
    const el = document.createElement(TAG) as Host;
    el.setAttribute('lang', 'es');
    container().appendChild(el);
    el.options = { role: 'student' };
    el.model = MODEL;

    await vi.waitFor(() => expect(regionLabel(el)).not.toBeNull(), LOAD);
    expect(el.getAttribute('lang')).toBe('es');
  });

  it('renders once options arrive when the host sets the model first', async () => {
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent) => errors.push(event.error);
    window.addEventListener('error', onError);
    const el = document.createElement(TAG) as Host;
    container().appendChild(el);
    el.model = MODEL;
    await new Promise((resolve) => setTimeout(resolve, 150));
    el.options = { role: 'student' };

    await vi.waitFor(() => expect(regionLabel(el)).not.toBeNull(), LOAD);
    window.removeEventListener('error', onError);
    expect(errors).toEqual([]);
  });
  it('falls back to the declared language when the player clears its locale', async () => {
    const subscribers: Array<(value: unknown) => void> = [];
    const player = document.createElement('div');
    player.addEventListener('context-request', (event) => {
      const request = event as Event & { context?: unknown; callback?: (value: unknown) => void; subscribe?: boolean };
      if (request.context !== interfaceLocaleContext || request.subscribe !== true || !request.callback) return;
      subscribers.push(request.callback);
      request.callback({ locale: 'ar', direction: 'rtl' });
    });
    document.body.appendChild(player);
    const el = document.createElement(TAG) as Host;
    player.appendChild(el);
    el.options = { role: 'student' };
    el.model = { ...MODEL, language: 'es_ES' };
    await vi.waitFor(() => expect(regionLabel(el)?.getAttribute('lang')).toBe('ar'), LOAD);

    subscribers.forEach((callback) => callback({ locale: undefined, direction: 'ltr' }));

    await vi.waitFor(() => expect(regionLabel(el)?.getAttribute('lang')).toBe('es'), LOAD);
  });

  it('prints the teacher instructions after a student render switches to instructor', async () => {
    const el = document.createElement(TAG) as Host;
    container().appendChild(el);
    el.options = { role: 'student' };
    el.model = { ...MODEL, teacherInstructionsEnabled: true, teacherInstructions: '<p>Read aloud slowly.</p>' };
    await vi.waitFor(() => expect(regionLabel(el)).not.toBeNull(), LOAD);
    expect(el.textContent).not.toContain('Read aloud slowly.');

    el.options = { role: 'instructor' };

    await vi.waitFor(() => expect(el.textContent).toContain('Read aloud slowly.'), LOAD);
  });
  it("gives the host back the page's lang when it leaves the page", async () => {
    const el = document.createElement(TAG) as Host;
    el.setAttribute('lang', 'fr');
    container().appendChild(el);
    el.options = { role: 'student' };
    el.model = { ...MODEL, language: 'ar' };
    await vi.waitFor(() => expect(el.getAttribute('lang')).toBe('ar'), LOAD);

    el.remove();

    expect(el.getAttribute('lang')).toBe('fr');
    expect(el.hasAttribute('dir')).toBe(false);
  });
});
