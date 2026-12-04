import { afterEach, describe, expect, it, vi } from 'vitest';
import { interfaceLocaleContext } from '@pie-element/shared-i18n';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { default: ExplicitConstructedResponse } = await import('../index.js');

type Host = HTMLElement & { model: object; session: object };

const TAG = 'test-ecr-interface-locale';
customElements.define(TAG, ExplicitConstructedResponse as unknown as CustomElementConstructor);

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

const model = {
  mode: 'gather',
  markup: '<p>The capital of France is {{0}}.</p>',
  choices: {},
  teacherInstructions: '<p>Read aloud.</p>',
};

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

describe('explicit-constructed-response interface locale', () => {
  it('renders the chrome in the player locale and keeps the content language', async () => {
    const { player } = mountPlayer('es');
    const el = mount(player, { language: 'en_US' });

    await vi.waitFor(() => expect(el.textContent).toContain('Mostrar instrucciones para el maestro'));
    expect(regionName(el)).toBe('Pregunta para completar espacios en blanco');
    expect(el.querySelector('h2')?.textContent).toBe('Pregunta para completar espacios en blanco');
    expect(el.getAttribute('lang')).toBe('en-US');
  });

  it('follows a locale change after the first render', async () => {
    const { player, publish } = mountPlayer('en-US');
    const el = mount(player, {});
    await vi.waitFor(() => expect(el.textContent).toContain('Show Teacher Instructions'));

    publish('es');

    await vi.waitFor(() => expect(el.textContent).toContain('Mostrar instrucciones para el maestro'));
    expect(regionName(el)).toBe('Pregunta para completar espacios en blanco');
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

  // `env.locale` sets only the content's `lang` and `dir`: a blank's toolbar is chrome, so for an
  // item declaring no language it stays English, as on develop.
  it('keeps the blank toolbars out of the env.locale content language', async () => {
    const el = mount(document.body, { contentLanguage: 'es-ES' });

    const toolbar = () => el.querySelector('[role="toolbar"]');
    await vi.waitFor(() => expect(toolbar()?.getAttribute('aria-label')).toBe('Editing tools'));
    // Give a Spanish catalog the chance to land and relabel it, as it did before the fix.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(toolbar()?.getAttribute('aria-label')).toBe('Editing tools');
    expect(el.querySelector('[role="textbox"]')?.getAttribute('lang')).toBe('es-ES');
  });

  // Invariant: with no player answering, the chrome follows the language the item declares.
  it("renders a Spanish-declaring item's chrome in Spanish without a player", async () => {
    const el = mount(document.body, { language: 'es_ES' });

    await vi.waitFor(() => expect(el.textContent).toContain('Mostrar instrucciones para el maestro'));
    expect(regionName(el)).toBe('Pregunta para completar espacios en blanco');
    expect(el.getAttribute('lang')).toBe('es-ES');
  });

  // A stored default in the content language (`env.locale` here, the item declaring none) is read as
  // the default once that language's catalog loads, so it renders in the chrome language, marked so.
  it('reads a stored default in the env.locale content language as the default', async () => {
    const storedFrenchDefault =
      'Remarque : la réponse affichée ci-dessus est la réponse correcte la plus courante pour cette question. Une ou plusieurs autres réponses correctes sont également définies et seront aussi reconnues comme correctes.';
    const { player } = mountPlayer('nl-NL');
    const el = mount(player, {
      contentLanguage: 'fr',
      mode: 'evaluate',
      choices: { 0: [{ label: 'Paris', value: '0' }, { label: 'Paree', value: '1' }] },
      showNote: true,
      note: storedFrenchDefault,
      feedback: { 0: 'correct' },
    });
    await vi.waitFor(() => expect(el.textContent).toContain('Juist antwoord weergeven'));

    const toggle = [...el.querySelectorAll('button, [role="button"]')].find((node) =>
      node.textContent?.includes('Juist antwoord weergeven'),
    ) as HTMLElement;
    toggle.click();

    await vi.waitFor(() => expect(el.textContent).toContain('Opmerking: het hierboven getoonde antwoord'));
    expect(el.textContent).not.toContain('Remarque');
    const note = [...el.querySelectorAll('[lang]')].find((node) => node.textContent?.startsWith('Opmerking'));
    expect(note?.getAttribute('lang')).toBe('nl-NL');
  });

  it('renders the alternates default in the player locale', async () => {
    const { player } = mountPlayer('es');
    const el = mount(player, {
      language: 'en_US',
      mode: 'evaluate',
      choices: { 0: [{ label: 'Paris', value: '0' }, { label: 'Paree', value: '1' }] },
      showNote: true,
      feedback: { 0: 'correct' },
    });
    await vi.waitFor(() => expect(el.textContent).toContain('Mostrar respuesta correcta'));

    expect(el.textContent).not.toContain('Nota:');

    const toggle = [...el.querySelectorAll('button, [role="button"]')].find((node) =>
      node.textContent?.includes('Mostrar respuesta correcta'),
    ) as HTMLElement;
    toggle.click();

    await vi.waitFor(() => expect(el.textContent).toContain('Nota: La respuesta que se muestra arriba'));
  });
});
