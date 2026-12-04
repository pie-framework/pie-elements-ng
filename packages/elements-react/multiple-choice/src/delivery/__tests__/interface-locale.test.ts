import { afterEach, describe, expect, it, vi } from 'vitest';
import { interfaceLocaleContext } from '@pie-element/shared-i18n';

import MultipleChoice from '../index';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

type Host = HTMLElement & { model: object; session: object };

customElements.define('test-mc-interface-locale', MultipleChoice as unknown as CustomElementConstructor);

/** A stand-in player: answers the element's interface-locale subscription with `locale`. */
function mountPlayer(locale: string, direction: 'ltr' | 'rtl' = 'ltr') {
  const player = document.createElement('div');
  player.addEventListener('context-request', (event) => {
    const request = event as Event & { context?: unknown; callback?: (value: unknown) => void; subscribe?: boolean };
    if (request.context !== interfaceLocaleContext || request.subscribe !== true) return;
    request.callback?.({ locale, direction });
  });
  document.body.appendChild(player);
  return player;
}

const mount = (locale: string, model: object, direction: 'ltr' | 'rtl' = 'ltr') => {
  const el = document.createElement('test-mc-interface-locale') as Host;
  mountPlayer(locale, direction).appendChild(el);
  el.model = {
    choiceMode: 'radio',
    prompt: '<p>Which one?</p>',
    choices: [
      { value: 'a', label: 'A' },
      { value: 'b', label: 'B' },
    ],
    // The content is English; the interface locale decides the chrome.
    language: 'en-US',
    ...model,
  };
  el.session = {};
  return el;
};

/** The node the host's `aria-labelledby` names the region with. */
const regionLabel = (el: HTMLElement) => {
  const id = el.getAttribute('aria-labelledby');
  return id ? (el.querySelector(`[id="${id}"]`) as HTMLElement | null) : null;
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('multiple-choice interface locale', () => {
  it('names the answer choices and the heading in the interface locale', async () => {
    const el = mount('nl-NL', { mode: 'gather' });

    await vi.waitFor(() => expect(el.querySelector('legend')?.textContent).toBe('Antwoordkeuzes'));
    expect(el.querySelector('h2')?.textContent).toBe('Meerkeuzevraag');
    // The content keeps its own language.
    expect(el.getAttribute('lang')).toBe('en-US');
  });

  it('names the region in the interface locale, on a node marked with it', async () => {
    const el = mount('nl-NL', { mode: 'gather' });

    await vi.waitFor(() => expect(regionLabel(el)?.textContent).toBe('Meerkeuzevraag'));
    expect(el.getAttribute('role')).toBe('region');
    expect(el.hasAttribute('aria-label')).toBe(false);
    expect(regionLabel(el)?.getAttribute('lang')).toBe('nl-NL');
    expect(regionLabel(el)?.getAttribute('dir')).toBe('ltr');
    // The host still names the content language.
    expect(el.getAttribute('lang')).toBe('en-US');
    expect(el.getAttribute('dir')).toBe('ltr');
  });

  it('marks a right-to-left interface locale on the region name, not on the content', async () => {
    const el = mount('ar', { mode: 'gather' }, 'rtl');

    await vi.waitFor(() => expect(regionLabel(el)?.textContent).toBe('سؤال الاختيار من متعدد'));
    expect(regionLabel(el)?.getAttribute('lang')).toBe('ar');
    expect(regionLabel(el)?.getAttribute('dir')).toBe('rtl');
    expect(el.getAttribute('lang')).toBe('en-US');
    expect(el.getAttribute('dir')).toBe('ltr');
  });

  // Invariant: with no player answering, the chrome follows the language the
  // item declares. Items declaring `es_ES` render Spanish chrome this way, and
  // pie-players answers only once a host chooses a locale so they keep it.
  it("falls back to the item's declared language when no player answers", async () => {
    const el = document.createElement('test-mc-interface-locale') as Host;
    document.body.appendChild(el);
    el.model = {
      choiceMode: 'radio',
      prompt: '<p>¿Cuál?</p>',
      choices: [
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
      ],
      language: 'es_ES',
      mode: 'gather',
    };
    el.session = {};

    await vi.waitFor(() => expect(el.querySelector('legend')?.textContent).toBe('Opciones de respuesta'));
    expect(regionLabel(el)?.textContent).toBe('Pregunta de opción múltiple');
    // The name carries the locale its catalog serves; the host, the item's declared tag.
    expect(regionLabel(el)?.getAttribute('lang')).toBe('es');
    expect(el.getAttribute('lang')).toBe('es-ES');
  });

  // Opt-in: a host that sets no interface locale and an item that declares no language render as
  // before, in English, and the host asserts no language over the content.
  it('renders English chrome and stamps no host language when neither is set', async () => {
    const el = document.createElement('test-mc-interface-locale') as Host;
    document.body.appendChild(el);
    el.model = {
      choiceMode: 'checkbox',
      prompt: '<p>Which ones?</p>',
      choices: [
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
      ],
      mode: 'gather',
    };
    el.session = {};

    await vi.waitFor(() => expect(regionLabel(el)?.textContent).toBe('Multiple Correct Answer Question'));
    expect(el.hasAttribute('lang')).toBe(false);
    expect(el.hasAttribute('dir')).toBe(false);
    // The name is English, so it says so, rather than inherit whatever surrounds the item.
    expect(regionLabel(el)?.getAttribute('lang')).toBe('en-US');
  });

  // The player's content language reaches the host alone; the English chrome keeps its own marking,
  // so an Arabic voice never reads it.
  it('keeps English chrome marked English inside env.locale content', async () => {
    const el = document.createElement('test-mc-interface-locale') as Host;
    document.body.appendChild(el);
    el.model = {
      choiceMode: 'radio',
      prompt: '<p>؟</p>',
      choices: [
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
      ],
      contentLanguage: 'ar',
      mode: 'gather',
    };
    el.session = {};

    await vi.waitFor(() => expect(regionLabel(el)?.textContent).toBe('Multiple Choice Question'));
    expect(el.getAttribute('lang')).toBe('ar');
    expect(el.getAttribute('dir')).toBe('rtl');
    expect(regionLabel(el)?.getAttribute('lang')).toBe('en-US');
    expect(regionLabel(el)?.getAttribute('dir')).toBe('ltr');
    // The hidden heading and the choices' legend are chrome too, so neither inherits the Arabic.
    for (const node of [el.querySelector('h2'), el.querySelector('legend')]) {
      expect(node?.getAttribute('lang')).toBe('en-US');
      expect(node?.getAttribute('dir')).toBe('ltr');
    }
  });

  it('labels the correct-answer toggle in the interface locale', async () => {
    const el = mount('nl-NL', { mode: 'evaluate', responseCorrect: false });

    await vi.waitFor(() => expect(el.textContent).toContain('Juist antwoord weergeven'));
    expect(el.textContent).not.toContain('Show correct answer');
  });
});
