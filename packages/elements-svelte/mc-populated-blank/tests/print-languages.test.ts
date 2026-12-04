// @vitest-environment jsdom
// DOMPurify needs jsdom here; vitest.setup.ts says why.
/**
 * Print stamps what delivery stamps: the host carries the content language (the declared one,
 * else the host's `env.locale`), and chrome nodes the chrome language (the interface locale, else
 * the declared one).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { interfaceLocaleContext } from '@pie-element/shared-i18n';
import McPopulatedBlankPrint from '../src/print/index.js';

const TAG = 'mc-populated-blank-print--version-0-0-0-print-languages-test';
if (!customElements.get(TAG)) {
  customElements.define(TAG, McPopulatedBlankPrint as CustomElementConstructor);
}

const MODEL = {
  id: '1',
  element: 'mc-populated-blank',
  prompt: '<p>Pick one</p>',
  template: '<p>I {{blank}} at it.</p>',
  choiceMode: 'text',
  choices: [
    { id: 'a', labelHtml: 'louk' },
    { id: 'b', labelHtml: 'look' },
  ],
  correctChoiceId: 'b',
  interactionMode: 'populate_blank',
  hasAudio: true,
  audioUrl: 'https://a.test/x.mp3',
};

/** A stand-in player, answering the interface-locale subscription when given a locale. */
function container(locale?: string, direction: 'ltr' | 'rtl' = 'ltr') {
  const player = document.createElement('div');
  if (locale) {
    player.addEventListener('context-request', (event) => {
      const request = event as Event & {
        context?: unknown;
        callback?: (value: unknown) => void;
        subscribe?: boolean;
      };
      if (request.context !== interfaceLocaleContext || request.subscribe !== true) return;
      request.callback?.({ locale, direction });
    });
  }
  document.body.appendChild(player);
  return player;
}

function mount({
  model = {},
  envLocale,
  locale,
  direction,
}: {
  model?: Record<string, unknown>;
  envLocale?: string;
  locale?: string;
  direction?: 'ltr' | 'rtl';
} = {}) {
  const el = document.createElement(TAG) as HTMLElement & { model: object; options: object };
  container(locale, direction).appendChild(el);
  el.options = { role: 'student', ...(envLocale ? { env: { locale: envLocale } } : {}) };
  el.model = { ...MODEL, ...model };
  flushSync();
  return el;
}

/** The chrome label printed before the audio URL. */
const audioLabel = (el: HTMLElement) =>
  el.querySelector('.mpb-print-audio strong') as HTMLElement | null;

afterEach(() => {
  document.body.innerHTML = '';
});

describe('mc-populated-blank print languages', () => {
  it.each([
    ['language', { language: 'es_ES' }],
    ['locale', { locale: 'es_ES' }],
  ])(
    'stamps a %s the item declares on the host, and the chrome in it',
    async (_field, declared) => {
      const el = mount({ model: declared });

      await vi.waitFor(() => expect(audioLabel(el)?.textContent).toBe('Audio:'));
      expect(el.getAttribute('lang')).toBe('es-ES');
      expect(el.getAttribute('dir')).toBe('ltr');
      expect(audioLabel(el)?.getAttribute('lang')).toBe('es');
      expect(audioLabel(el)?.getAttribute('dir')).toBe('ltr');
    }
  );

  it('stamps env.locale on the host of an item that declares none, and keeps the chrome English', async () => {
    const el = mount({ envLocale: 'ar' });

    await vi.waitFor(() => expect(audioLabel(el)?.textContent).toBe('Audio:'));
    expect(el.getAttribute('lang')).toBe('ar');
    expect(el.getAttribute('dir')).toBe('rtl');
    expect(audioLabel(el)?.getAttribute('lang')).toBe('en-US');
    expect(audioLabel(el)?.getAttribute('dir')).toBe('ltr');
  });

  it('stamps nothing on the host when neither names a language', async () => {
    const el = mount();

    await vi.waitFor(() => expect(audioLabel(el)?.textContent).toBe('Audio:'));
    expect(el.hasAttribute('lang')).toBe(false);
    expect(el.hasAttribute('dir')).toBe(false);
    expect(audioLabel(el)?.getAttribute('lang')).toBe('en-US');
  });

  it('renders the chrome in a host interface locale, keeping the content language on the host', async () => {
    const el = mount({ model: { language: 'es_ES' }, locale: 'ar', direction: 'rtl' });

    await vi.waitFor(() => expect(audioLabel(el)?.textContent).toBe('الصوت:'));
    expect(audioLabel(el)?.getAttribute('lang')).toBe('ar');
    expect(audioLabel(el)?.getAttribute('dir')).toBe('rtl');
    expect(el.getAttribute('lang')).toBe('es-ES');
    expect(el.getAttribute('dir')).toBe('ltr');
  });
  it('keeps a lang the page put on the host when nothing names a language', async () => {
    const el = document.createElement(TAG) as HTMLElement & { model: object; options: object };
    el.setAttribute('lang', 'es');
    container().appendChild(el);
    el.options = { role: 'student' };
    el.model = MODEL;
    flushSync();

    await vi.waitFor(() => expect(audioLabel(el)?.textContent).toBe('Audio:'));
    expect(el.getAttribute('lang')).toBe('es');
  });
  it("gives the host back the page's lang when it leaves the page", async () => {
    const el = document.createElement(TAG) as HTMLElement & { model: object; options: object };
    el.setAttribute('lang', 'fr');
    container().appendChild(el);
    el.options = { role: 'student' };
    el.model = { ...MODEL, language: 'ar' };
    flushSync();
    await vi.waitFor(() => expect(el.getAttribute('lang')).toBe('ar'));

    el.remove();

    await vi.waitFor(() => expect(el.getAttribute('lang')).toBe('fr'));
    expect(el.hasAttribute('dir')).toBe(false);
  });
});
