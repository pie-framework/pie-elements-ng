import { afterEach, describe, expect, it, vi } from 'vitest';
import { interfaceLocaleContext } from '@pie-element/shared-i18n';

import PiePassage from '../index';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

type Host = HTMLElement & { model: object };

customElements.define('test-passage-locale', PiePassage as unknown as CustomElementConstructor);

const model = {
  passages: [{ title: 'Only', text: '<p>Texto</p>', teacherInstructions: '<p>Notas</p>' }],
};

// Answers the element's interface-locale request the way a player does.
const provide = (ancestor: HTMLElement, locale: string) =>
  ancestor.addEventListener('context-request', (event) => {
    const request = event as Event & { context?: unknown; callback?: (value: unknown) => void };
    if (request.context === interfaceLocaleContext) request.callback?.({ locale, direction: 'ltr' });
  });

const mount = async (passageModel: object, locale?: string) => {
  const player = document.createElement('div');
  if (locale) provide(player, locale);
  document.body.appendChild(player);
  const el = document.createElement('test-passage-locale') as Host;
  player.appendChild(el);
  el.model = passageModel;
  await vi.waitFor(() => expect(el.querySelector('.tabpanel-0')).not.toBeNull());
  return el;
};

afterEach(() => {
  document.body.innerHTML = '';
});

/** The region's name: the text of the node the host's `aria-labelledby` points at. */
const regionName = (el: Element) => {
  const id = el.getAttribute('aria-labelledby');
  return id ? (el.querySelector(`[id="${id}"]`)?.textContent ?? null) : null;
};

describe('passage interface locale', () => {
  it('names the region and the teacher-instructions control in the player locale', async () => {
    const el = await mount(model, 'es');
    expect(regionName(el)).toBe('Pasaje');
    expect(el.textContent).toContain('Mostrar instrucciones para el maestro');
    // The content language stays the item's: none declared, none asserted.
    expect(el.getAttribute('lang')).toBeNull();
  });

  it("falls back to the item's declared language without a player", async () => {
    const el = await mount({ ...model, language: 'es_MX' });
    expect(regionName(el)).toBe('Pasaje');
  });

  it('labels an untitled passage tab in the player locale', async () => {
    const el = await mount({ passages: [{ label: 'Primero', title: 'Primero', text: '<p>Uno</p>' }, { label: '', text: '<p>Dos</p>' }] }, 'es');
    const tabs = [...el.querySelectorAll('[role="tab"]')].map((tab) => tab.textContent);
    expect(tabs).toEqual(['Primero', 'Pasaje 2']);
  });

  // The numbered label is chrome; an authored tab title stays content, in the host's language.
  it('marks a numbered tab label in the chrome language inside Arabic content', async () => {
    const el = await mount({ passages: [{ label: '', text: '<p>Uno</p>' }, { label: '', text: '<p>Dos</p>' }], contentLanguage: 'ar' });
    const label = el.querySelector('.passage-label');
    expect(label?.textContent?.trim()).toBe('Passage 1');
    expect(label?.getAttribute('lang')).toBe('en-US');
    expect(label?.getAttribute('dir')).toBe('ltr');
  });

  it('renders English when neither declares one', async () => {
    const el = await mount(model);
    expect(regionName(el)).toBe('Passage');
    expect(el.textContent).toContain('Show Teacher Instructions');
  });

  // The host takes the content language the controller resolved (`env.locale` for an item declaring
  // none); the chrome keeps its fallback, the declared language, so it renders as before.
  it('stamps the resolved content language on the host and keeps the chrome as before', async () => {
    const el = await mount({ ...model, contentLanguage: 'ar' });
    expect(regionName(el)).toBe('Passage');
    expect(el.getAttribute('lang')).toBe('ar');
    expect(el.getAttribute('dir')).toBe('rtl');
    // The English region name keeps its own marking inside the Arabic content.
    const label = el.querySelector(`[id="${el.getAttribute('aria-labelledby')}"]`);
    expect(label?.getAttribute('lang')).toBe('en-US');
    expect(label?.getAttribute('dir')).toBe('ltr');
  });
});
