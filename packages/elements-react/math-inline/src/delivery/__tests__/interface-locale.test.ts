import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { interfaceLocaleContext } from '@pie-element/shared-i18n';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));
vi.mock('mathlive', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  MathfieldElement: (await import('./fake-mathlive')).FakeMathfieldElement,
}));

// Load MathLive before the first field mounts, as on a page that already shows math.
beforeAll(async () => {
  const { loadMathLive } = await import('@pie-lib/math-input-mathlive');
  await loadMathLive();
});

const { default: MathInline } = await import('../index.js');

type Host = HTMLElement & { model: object; session: object };

const TAG = 'test-math-inline-interface-locale';
customElements.define(TAG, MathInline as unknown as CustomElementConstructor);

// The first render waits for MathLive's module graph to load.
const LOAD = { timeout: 10_000 };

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

// A view model as the controller hands it to delivery, for a student gathering.
const viewModel = (language?: string) => ({
  language,
  disabled: false,
  view: false,
  config: {
    id: '1',
    expression: '{{response}} + 1 = 2',
    responseType: 'Advanced Multi',
    responses: [],
    env: { mode: 'gather', role: 'student' },
  },
});

function mount(parent: HTMLElement, language?: string) {
  const el = document.createElement(TAG) as Host;
  parent.appendChild(el);
  el.model = viewModel(language);
  el.session = { answers: { r1: { value: '' } } };
  return el;
}

const heading = (el: Element) => el.querySelector('h2')?.textContent;

afterEach(() => {
  document.body.innerHTML = '';
});

/** The region's name: the text of the node the host's `aria-labelledby` points at. */
const regionName = (el: Element) => {
  const id = el.getAttribute('aria-labelledby');
  return id ? (el.querySelector(`[id="${id}"]`)?.textContent ?? null) : null;
};

describe('math-inline interface locale', () => {
  it('renders the chrome in the player locale and keeps the content language', async () => {
    const { player } = mountPlayer('es');
    const el = mount(player, 'en_US');

    await vi.waitFor(() => expect(heading(el)).toBe('Pregunta de respuesta con ecuación matemática'), LOAD);
    expect(regionName(el)).toBe('Pregunta de respuesta matemática');
    await vi.waitFor(() => expect(el.textContent).toContain('Este campo admite la entrada'), LOAD);
    expect(el.getAttribute('lang')).toBe('en-US');
  });

  it('follows a locale change after the first render', async () => {
    const { player, publish } = mountPlayer('en-US');
    const el = mount(player);
    await vi.waitFor(() => expect(heading(el)).toBe('Math Equation Response Question'), LOAD);

    publish('es');

    await vi.waitFor(() => expect(heading(el)).toBe('Pregunta de respuesta con ecuación matemática'));
    expect(regionName(el)).toBe('Pregunta de respuesta matemática');
  });

  it('stamps no lang on an item that declares none', async () => {
    const { player } = mountPlayer('es');
    const el = mount(player);

    await vi.waitFor(() => expect(heading(el)).toBe('Pregunta de respuesta con ecuación matemática'), LOAD);
    expect(el.getAttribute('lang')).toBeNull();
  });

  // Invariant: with no player answering, the chrome follows the language the item declares.
  it("renders a Spanish-declaring item's chrome in Spanish without a player", async () => {
    const el = mount(document.body, 'es_ES');

    await vi.waitFor(() => expect(heading(el)).toBe('Pregunta de respuesta con ecuación matemática'), LOAD);
    expect(regionName(el)).toBe('Pregunta de respuesta matemática');
    expect(el.getAttribute('lang')).toBe('es-ES');
  });

  // The host takes the content language the controller resolved (`env.locale` for an item declaring
  // none); the chrome keeps its fallback, the declared language, so it renders as before.
  it('stamps the resolved content language on the host and keeps the chrome as before', async () => {
    const el = document.createElement(TAG) as Host;
    document.body.appendChild(el);
    el.model = { ...viewModel(), contentLanguage: 'ar' };
    el.session = { answers: { r1: { value: '' } } };

    await vi.waitFor(() => expect(heading(el)).toBe('Math Equation Response Question'), LOAD);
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

  // Legacy players (PD-2483): their multi-part container is marked with the item's declared language.
  it("marks a legacy player's .player-container with the declared language", async () => {
    const container = document.createElement('div');
    container.className = 'player-container';
    document.body.appendChild(container);
    const el = mount(container, 'es_ES');

    await vi.waitFor(() => expect(el.getAttribute('lang')).toBe('es-ES'), LOAD);
    expect(container.getAttribute('lang')).toBe('es-ES');
    expect(container.getAttribute('dir')).toBe('ltr');
  });

  // The pie-players item player marks its own content root from `env.locale`; the element leaves it be.
  it("leaves a pie-players content root's language alone", async () => {
    const contentRoot = document.createElement('div');
    contentRoot.className = 'pie-item-player';
    contentRoot.setAttribute('data-pie-content', '');
    contentRoot.setAttribute('lang', '');
    contentRoot.setAttribute('dir', 'auto');
    document.body.appendChild(contentRoot);
    const el = mount(contentRoot);

    await vi.waitFor(() => expect(heading(el)).toBe('Math Equation Response Question'), LOAD);
    expect(contentRoot.getAttribute('lang')).toBe('');
    expect(contentRoot.getAttribute('dir')).toBe('auto');
    // An item declaring no language asserts none over the root's.
    expect(el.hasAttribute('lang')).toBe(false);
  });
});
