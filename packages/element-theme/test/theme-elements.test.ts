import { describe, expect, it } from 'vitest';
import { definePieElementTheme, PieElementThemeElement } from '../src/theme-elements.js';

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

function appendAndConnect<T extends HTMLElement>(el: T): T {
  document.body.appendChild(el);
  return el;
}

// The variables a theme wrapper sets on itself.
function themeValues(theme: string) {
  definePieElementTheme();
  const wrapper = document.createElement('pie-element-theme');
  wrapper.setAttribute('theme', theme);
  appendAndConnect(wrapper);
  return (name: string) => wrapper.style.getPropertyValue(name).trim();
}

// The keypad key as render-ui's keypadButton() paints it: rgb(188, 194, 229) re-expressed as a
// half share of a hue over the page.
const keypadKey = (page: string) =>
  `#${[121, 133, 203]
    .map((hue, i) => {
      const channel = Number.parseInt(page.slice(1 + 2 * i, 3 + 2 * i), 16);
      return Math.round(hue * 0.5 + channel * 0.5)
        .toString(16)
        .padStart(2, '0');
    })
    .join('')}`;

// The canonical tokens pie-players' registry requires and both its base themes set. The six
// --pie-choice-* states are required too, but the base themes leave them unset.
const REGISTRY_TOKENS = [
  '--pie-button-bg',
  '--pie-button-color',
  '--pie-button-border',
  '--pie-button-hover-bg',
  '--pie-button-hover-color',
  '--pie-button-hover-border',
  '--pie-button-active-bg',
  '--pie-button-focus-outline',
  '--pie-focus-keyboard-outline',
  '--pie-highlight',
  '--pie-content-emphasis',
  '--pie-scrim',
  '--pie-shadow',
  '--pie-fixed-hue-collapse',
];

const COMPONENT_COLOUR_HOOKS = [
  '--choice-input-color',
  '--choice-input-selected-color',
  '--choice-input-disabled-color',
  '--feedback-correct-bg-color',
  '--feedback-incorrect-bg-color',
  '--before-border-color',
  '--arrow-color',
  '--tick-color',
  '--line-stroke',
  '--point-fill',
  '--point-stroke',
  '--correct-answer-toggle-label-color',
  '--pie-primary-text',
];

describe('pie-element-theme', () => {
  it('applies default light theme variables to itself', () => {
    definePieElementTheme();

    const wrapper = appendAndConnect(document.createElement('pie-element-theme'));

    expect(wrapper).toBeInstanceOf(PieElementThemeElement);
    expect(wrapper.getAttribute('data-theme')).toBe('light');
    expect(wrapper.style.getPropertyValue('--pie-primary').trim()).toBeTruthy();
  });

  it('merges variables override after generated theme vars', () => {
    definePieElementTheme();

    const wrapper = appendAndConnect(document.createElement('pie-element-theme'));
    wrapper.setAttribute('variables', JSON.stringify({ '--pie-primary': '#123456' }));

    expect(wrapper.style.getPropertyValue('--pie-primary').trim()).toBe('#123456');
  });

  // pie-players' convention: --pie-white is the page colour and --pie-black the ink, in every theme.
  it.each(['light', 'dark'])(
    'sets --pie-white to the %s page colour and --pie-black to its ink',
    (theme) => {
      definePieElementTheme();

      const wrapper = document.createElement('pie-element-theme');
      wrapper.setAttribute('theme', theme);
      appendAndConnect(wrapper);
      const value = (name: string) => wrapper.style.getPropertyValue(name).trim();

      expect(value('--pie-white')).toBe(value('--pie-background'));
      expect(value('--pie-black')).toBe(value('--pie-text'));
    }
  );

  // The page colour is the ink on a primary fill and on its hovered state.
  it.each(['light', 'dark'])('keeps --pie-white ink at 4.5:1 on the %s primary fills', (theme) => {
    definePieElementTheme();

    const wrapper = document.createElement('pie-element-theme');
    wrapper.setAttribute('theme', theme);
    appendAndConnect(wrapper);
    const value = (name: string) => wrapper.style.getPropertyValue(name).trim();

    expect(contrast(value('--pie-white'), value('--pie-primary'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(value('--pie-white'), value('--pie-primary-dark'))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['light', 'dark'])(
    'keeps --pie-missing text at 4.5:1 on the %s page and panel backgrounds',
    (theme) => {
      definePieElementTheme();

      const wrapper = document.createElement('pie-element-theme');
      wrapper.setAttribute('theme', theme);
      appendAndConnect(wrapper);
      const value = (name: string) => wrapper.style.getPropertyValue(name).trim();

      expect(contrast(value('--pie-missing'), value('--pie-background'))).toBeGreaterThanOrEqual(
        4.5
      );
      expect(
        contrast(value('--pie-missing'), value('--pie-background-dark'))
      ).toBeGreaterThanOrEqual(4.5);
    }
  );

  it.each(['light', 'dark'])(
    'emits the registry tokens pie-players sets in its base themes under %s, and no choice state',
    (theme) => {
      const value = themeValues(theme);

      for (const token of REGISTRY_TOKENS) {
        expect(value(token), token).not.toBe('');
      }
      expect(value('--pie-choice-selected-bg')).toBe('');
      expect(value('--pie-choice-hover-bg')).toBe('');
    }
  );

  // No pie-players scheme sets these, so each reader falls back to its --pie-* role.
  it.each(['light', 'dark'])('leaves the component colour hooks unset under %s', (theme) => {
    const value = themeValues(theme);

    for (const hook of COMPONENT_COLOUR_HOOKS) {
      expect(value(hook), hook).toBe('');
    }
  });

  it.each(['light', 'dark'])('keeps the %s button tokens legible', (theme) => {
    const value = themeValues(theme);
    const page = value('--pie-background');

    for (const fill of ['--pie-button-bg', '--pie-button-hover-bg', '--pie-button-active-bg']) {
      expect(contrast(value('--pie-button-color'), value(fill)), fill).toBeGreaterThanOrEqual(4.5);
    }
    expect(
      contrast(value('--pie-button-hover-color'), value('--pie-button-hover-bg'))
    ).toBeGreaterThanOrEqual(4.5);
    expect(contrast(value('--pie-button-border'), page)).toBeGreaterThanOrEqual(3);
    expect(contrast(value('--pie-button-hover-border'), page)).toBeGreaterThanOrEqual(3);
    expect(contrast(value('--pie-button-focus-outline'), page)).toBeGreaterThanOrEqual(3);
  });

  // A keypad key is the control drawn on its own fill that --pie-focus-keyboard-outline is for.
  it.each(['light', 'dark'])(
    'keeps the %s keyboard focus ring at 3:1 on the page and on a keypad key',
    (theme) => {
      const value = themeValues(theme);
      const page = value('--pie-background');

      expect(contrast(value('--pie-focus-keyboard-outline'), page)).toBeGreaterThanOrEqual(3);
      expect(
        contrast(value('--pie-focus-keyboard-outline'), keypadKey(page))
      ).toBeGreaterThanOrEqual(3);
    }
  );

  it.each(['light', 'dark'])(
    'keeps the %s ink readable on the highlight, and the emphasis on the page',
    (theme) => {
      const value = themeValues(theme);

      expect(contrast(value('--pie-text'), value('--pie-highlight'))).toBeGreaterThanOrEqual(4.5);
      expect(
        contrast(value('--pie-content-emphasis'), value('--pie-background'))
      ).toBeGreaterThanOrEqual(4.5);
    }
  );

  it('supports wrapping unified player tags', () => {
    definePieElementTheme();

    const wrapper = appendAndConnect(document.createElement('pie-element-theme'));
    const deliveryPlayer = document.createElement('pie-element-player');
    deliveryPlayer.setAttribute('view', 'delivery');
    const printPlayer = document.createElement('pie-element-player');
    printPlayer.setAttribute('view', 'print');

    wrapper.appendChild(deliveryPlayer);
    wrapper.appendChild(printPlayer);

    expect(wrapper.querySelector('pie-element-player[view="delivery"]')).toBeTruthy();
    expect(wrapper.querySelector('pie-element-player[view="print"]')).toBeTruthy();
  });
});
