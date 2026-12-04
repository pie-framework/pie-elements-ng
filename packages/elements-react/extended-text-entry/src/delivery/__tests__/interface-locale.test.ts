import { afterEach, describe, expect, it, vi } from 'vitest';
import { interfaceLocaleContext } from '@pie-element/shared-i18n';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { default: RootExtendedTextEntry } = await import('../index.js');

type Host = HTMLElement & { model: object; session: object };

const TAG = 'test-ete-interface-locale';
customElements.define(TAG, RootExtendedTextEntry as unknown as CustomElementConstructor);

/** A stand-in player; `publish` changes the locale it answers the element's subscription with. */
function mountPlayer(locale: string) {
  const player = document.createElement('div');
  const subscribers: Array<(value: unknown) => void> = [];
  player.addEventListener('context-request', (event) => {
    const request = event as Event & { context?: unknown; callback?: (value: unknown) => void; subscribe?: boolean };
    if (request.context !== interfaceLocaleContext || request.subscribe !== true || !request.callback) return;
    subscribers.push(request.callback);
    request.callback({ locale, direction: 'ltr' });
  });
  document.body.appendChild(player);
  return {
    player,
    publish: (next: string) => subscribers.forEach((callback) => callback({ locale: next, direction: 'ltr' })),
  };
}

const model = { prompt: '<p>Describe the water cycle.</p>', teacherInstructions: '<p>Read aloud.</p>' };

function mount(parent: HTMLElement, itemModel: object) {
  const el = document.createElement(TAG) as Host;
  parent.appendChild(el);
  el.model = { ...model, ...itemModel };
  el.session = {};
  return el;
}

afterEach(() => {
  document.body.innerHTML = '';
});

/** The region's name: the text of the node the host's `aria-labelledby` points at. */
const regionName = (el: Element) => {
  const id = el.getAttribute('aria-labelledby');
  return id ? (el.querySelector(`[id="${id}"]`)?.textContent ?? null) : null;
};

describe('extended-text-entry interface locale', () => {
  it('renders the chrome in the player locale and keeps the content language', async () => {
    const { player } = mountPlayer('es');
    const el = mount(player, { language: 'en_US' });

    await vi.waitFor(() => expect(el.textContent).toContain('Mostrar instrucciones para el maestro'));
    expect(regionName(el)).toBe('Pregunta de respuesta escrita');
    expect(el.textContent).toContain('Pregunta de respuesta construida');
    expect(el.getAttribute('lang')).toBe('en-US');
  });

  it('follows a locale change after the first render', async () => {
    const { player, publish } = mountPlayer('en-US');
    const el = mount(player, {});
    await vi.waitFor(() => expect(el.textContent).toContain('Show Teacher Instructions'));

    publish('es');

    await vi.waitFor(() => expect(el.textContent).toContain('Mostrar instrucciones para el maestro'));
    expect(regionName(el)).toBe('Pregunta de respuesta escrita');
  });

  it('stamps no lang on an item that declares none', async () => {
    const { player } = mountPlayer('es');
    const el = mount(player, {});

    await vi.waitFor(() => expect(el.textContent).toContain('Mostrar instrucciones para el maestro'));
    expect(el.getAttribute('lang')).toBeNull();
  });

  // The host takes the content language the controller resolved (`env.locale` for an item declaring
  // none); the chrome keeps its fallback, the declared language, so it renders as before.
  it('stamps the resolved content language on the host and keeps the chrome as before', async () => {
    const el = mount(document.body, { contentLanguage: 'ar' });

    await vi.waitFor(() => expect(el.textContent).toContain('Show Teacher Instructions'));
    expect(el.getAttribute('lang')).toBe('ar');
    expect(el.getAttribute('dir')).toBe('rtl');
    // So does the hidden heading, chrome too.
    expect(el.querySelector('h2')?.getAttribute('lang')).toBe('en-US');
    expect(el.querySelector('h2')?.getAttribute('dir')).toBe('ltr');
    // The English region name keeps its own marking inside the Arabic content.
    const label = el.querySelector(`[id="${el.getAttribute('aria-labelledby')}"]`);
    expect(label?.getAttribute('lang')).toBe('en-US');
    expect(label?.getAttribute('dir')).toBe('ltr');
  });

  // `env.locale` sets only the content's `lang` and `dir`: the response editor's toolbar is chrome,
  // so for an item declaring no language it stays English, as on develop.
  it('keeps the response toolbar out of the env.locale content language', async () => {
    const el = mount(document.body, { contentLanguage: 'es-ES' });

    const toolbar = () => el.querySelector('[role="toolbar"]');
    await vi.waitFor(() => expect(toolbar()?.getAttribute('aria-label')).toBe('Editing tools'));
    // Give a Spanish catalog the chance to land and relabel it, as it did before the fix.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(toolbar()?.getAttribute('aria-label')).toBe('Editing tools');
    const labels = [...toolbar()!.querySelectorAll('button')].map((b) => b.getAttribute('aria-label'));
    expect(labels).toContain('Done');
    expect(labels).not.toContain('Listo');
    expect(el.querySelector('[role="textbox"]')?.getAttribute('lang')).toBe('es-ES');
  });

  // Invariant: with no player answering, the chrome follows the language the item declares.
  it("renders a Spanish-declaring item's chrome in Spanish without a player", async () => {
    const el = mount(document.body, { language: 'es_ES' });

    await vi.waitFor(() => expect(el.textContent).toContain('Mostrar instrucciones para el maestro'));
    expect(regionName(el)).toBe('Pregunta de respuesta escrita');
    expect(el.getAttribute('lang')).toBe('es-ES');
  });

  it('labels the annotation comment editor in the player locale', async () => {
    const { player } = mountPlayer('es');
    const el = mount(player, { language: 'en_US', annotatorMode: true, disabledAnnotator: false });

    await vi.waitFor(() => expect(el.querySelector('label')?.textContent).toBe('Comentario'));
  });
});
