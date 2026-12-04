import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));
vi.mock('mathlive', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  MathfieldElement: (await import('./fake-mathlive')).FakeMathfieldElement,
}));

beforeAll(async () => {
  const { loadMathLive } = await import('@pie-lib/math-input-mathlive');
  await loadMathLive();
});

const { default: MathInline } = await import('../index.js');
const { default: enUS } = await import('../../i18n/en-US.js');
const { default: es } = await import('../../i18n/es.js');

type Host = HTMLElement & { model: object; session: object };

const TAG = 'test-math-inline-content-language-note';
customElements.define(TAG, MathInline as unknown as CustomElementConstructor);

const LOAD = { timeout: 10_000 };

afterEach(() => {
  document.body.innerHTML = '';
});

// An item that declares no language takes its content language from the player's `env.locale`. A
// note stored as that language's shipped default is the default, as in explicit-constructed-response,
// so it renders in the chrome language rather than as authored Spanish.
describe('math-inline stored default note', { timeout: 15_000 }, () => {
  it("counts the content language's default as absent when only env.locale names it", async () => {
    const el = document.createElement(TAG) as Host;
    document.body.appendChild(el);
    el.model = {
      contentLanguage: 'es',
      disabled: true,
      view: true,
      config: {
        id: '1',
        expression: '{{response}}',
        responseType: 'Advanced Multi',
        responses: [{ id: '1', answer: '1' }],
        showNote: true,
        note: es.primaryCorrectWithAlternates,
        env: { mode: 'view', role: 'instructor' },
      },
    };
    el.session = {};

    await vi.waitFor(
      () => expect(el.textContent).toContain(enUS.primaryCorrectWithAlternates.replace(/^Note:\s*/, '')),
      LOAD,
    );
    expect(el.textContent).not.toContain(es.primaryCorrectWithAlternates.replace(/^Nota:\s*/, ''));
  });
});
