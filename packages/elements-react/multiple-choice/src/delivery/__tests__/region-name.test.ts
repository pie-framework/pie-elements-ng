import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { default: MultipleChoice } = await import('../index.js');

const TAG = 'pie-multiple-choice-region-name-test';
if (!customElements.get(TAG)) {
  customElements.define(TAG, MultipleChoice as CustomElementConstructor);
}

const choices = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B' },
];

function mount(model: Record<string, unknown>) {
  const element = document.createElement(TAG) as any;
  document.body.appendChild(element);
  element.model = { prompt: 'p', choices, ...model };
  element.session = {};
  return element;
}

/** The region's name: the text of the node the host's `aria-labelledby` points at. */
const regionName = (element: HTMLElement) => {
  const id = element.getAttribute('aria-labelledby');
  return id ? (element.querySelector(`[id="${id}"]`)?.textContent ?? null) : null;
};

describe('multiple-choice region name', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it.each([
    ['radio', 'en_US', 'Multiple Choice Question'],
    ['checkbox', 'en_US', 'Multiple Correct Answer Question'],
    ['radio', 'es_ES', 'Pregunta de opción múltiple'],
    ['checkbox', 'es_ES', 'Pregunta con varias respuestas correctas'],
    ['radio', undefined, 'Multiple Choice Question'],
  ])('names a %s item in the %s item language', async (choiceMode, language, name) => {
    const element = mount({ choiceMode, language });

    // A language not yet resident loads before the element renders.
    await vi.waitFor(() => expect(regionName(element)).toBe(name));
    expect(element.getAttribute('role')).toBe('region');
    // The host carries the content language, so it holds no chrome text of its own.
    expect(element.hasAttribute('aria-label')).toBe(false);
  });

  it('follows a language change after the first render', async () => {
    const element = mount({ choiceMode: 'radio', language: 'en_US' });
    await vi.waitFor(() => expect(regionName(element)).toBe('Multiple Choice Question'));

    element.model = { prompt: 'p', choices, choiceMode: 'radio', language: 'es_ES' };

    await vi.waitFor(() => expect(regionName(element)).toBe('Pregunta de opción múltiple'));
  });

  it.each([
    ['es_MX', 'es-MX', 'ltr'],
    ['ar', 'ar', 'rtl'],
    [undefined, null, null],
    ['Spanish', null, null],
  ])('stamps %j on its own host as lang %s, dir %s', async (language, lang, dir) => {
    document.documentElement.setAttribute('lang', 'nl');
    const element = mount({ choiceMode: 'radio', language });

    await vi.waitFor(() => expect(regionName(element)).not.toBeNull());
    expect(element.getAttribute('lang')).toBe(lang);
    expect(element.getAttribute('dir')).toBe(dir);
    expect(document.documentElement.getAttribute('lang')).toBe('nl');
  });
});
