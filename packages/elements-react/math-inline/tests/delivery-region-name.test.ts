import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/delivery/main.js', () => ({ default: () => null }));
const roots = vi.hoisted(() => ({ last: null as any }));
vi.mock('react-dom/client', () => ({
  createRoot: () => ({
    render: (element: any) => {
      roots.last = element;
      // Commit, as React does: a mounted node's ref is called with it, which is when the label names the host.
      for (const child of [element?.props?.children].flat()) {
        if (typeof child?.ref === 'function') child.ref(document.createElement('span'));
      }
    },
    unmount: () => {},
  }),
}));

const { default: MathInline } = await import('../src/delivery/index.js');

const TAG = 'pie-math-inline-region-name-test';
if (!customElements.get(TAG)) {
  customElements.define(TAG, MathInline as CustomElementConstructor);
}

/** The region's name: the label the last render drew under the id the host's `aria-labelledby` names. */
const regionName = (element: HTMLElement) => {
  const id = element.getAttribute('aria-labelledby');
  const label = [roots.last?.props?.children].flat().find((child: any) => id && child?.props?.id === id);
  return label?.props?.children ?? null;
};

function mount() {
  const element = document.createElement(TAG) as any;
  document.body.appendChild(element);
  return element;
}

describe('math-inline region name', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  // The host carries the content language, so it holds no chrome text of its own. Before the first
  // render it names nothing, rather than point at a label not yet drawn.
  it('holds no aria-label, and no reference before it renders', () => {
    const element = mount();
    expect(element.hasAttribute('aria-label')).toBe(false);
    expect(element.hasAttribute('aria-labelledby')).toBe(false);
  });

  it.each([
    ['en_US', 'Math Response Question'],
    ['es_ES', 'Pregunta de respuesta matemática'],
    [undefined, 'Math Response Question'],
  ])('follows the %s item language', async (language, name) => {
    const element = mount();

    element.model = { language };
    element.session = {};

    await vi.waitFor(() => expect(regionName(element)).toBe(name));
  });

  it('follows a language change after the first render', async () => {
    const element = mount();
    element.model = { language: 'en_US' };
    element.session = {};

    element.model = { language: 'es_ES' };

    await vi.waitFor(() => expect(regionName(element)).toBe('Pregunta de respuesta matemática'));
  });
});
