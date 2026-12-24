import { describe, expect, it } from 'vitest';
import {
  defaults,
  editorToolbar,
  editorToolbarInk,
  editorToolbarPressed,
  keypadButton,
  keypadButtonHover,
  keypadButtonOperator,
  keypadButtonOperatorHover,
  keypadEmptyPlaceholder,
  keypadInk,
} from '../src/color';
import { channels, contrast, type RGB } from './contrast';
import { paint } from './css-color';

// What the browser paints for the helper's color-mix over a given --pie-background.
const mixOver = (css: string, background: RGB): RGB => {
  const [, hue, share] = /color-mix\(in srgb, rgb\(([\d. ]+)\) ([\d.]+)%/.exec(css)!;
  const p = Number(share) / 100;
  return hue.split(' ').map((c, i) => Math.round(Number(c) * p + background[i] * (1 - p)));
};

// What the browser paints for keypadInk() from a given --pie-text.
const shadeInk = (css: string, ink: RGB): RGB => {
  const [, floor, sum] = /clamp\(([\d.]+), \(r \+ g \+ b\) \/ (\d+), 1\)/.exec(css)!;
  const f = Math.min(1, Math.max(Number(floor), (ink[0] + ink[1] + ink[2]) / Number(sum)));
  return ink.map((c) => Math.round(c * f));
};

const WHITE = [255, 255, 255];
// The dark preset's --pie-background and --pie-text.
const DARK_BACKGROUND = [26, 32, 44];
const DARK_INK = [226, 232, 240];

const fills = [
  ['keypad key', keypadButton, defaults.KEYPAD_BUTTON],
  ['keypad operator', keypadButtonOperator, defaults.KEYPAD_BUTTON_OPERATOR],
  ['keypad key hover', keypadButtonHover, defaults.KEYPAD_BUTTON_HOVER],
  ['keypad operator hover', keypadButtonOperatorHover, defaults.KEYPAD_BUTTON_OPERATOR_HOVER],
  ['keypad empty slot', keypadEmptyPlaceholder, defaults.KEYPAD_EMPTY_PLACEHOLDER],
  ['editor toolbar', editorToolbar, defaults.EDITOR_TOOLBAR],
] as const;

describe('fills mixed into the scheme background', () => {
  it.each(fills)('%s reads --pie-background and falls back to white', (_, fill) => {
    expect(fill()).toContain('var(--pie-background, #ffffff))');
  });

  it.each(fills)('%s renders its authored literal over white', (_, fill, literal) => {
    expect(mixOver(fill(), WHITE)).toEqual(channels(literal));
  });

  it.each(fills.slice(0, 4))('%s keeps the dark preset ink at 4.5:1 or more', (_, fill) => {
    expect(contrast(DARK_INK, mixOver(fill(), DARK_BACKGROUND))).toBeGreaterThanOrEqual(4.5);
  });

  // The editable-html-tip-tap and math-toolbar Done checks, on the toolbar fill and the Correct Answer card.
  it.each([
    ['the light preset', [46, 125, 50], WHITE],
    ['the dark preset', [102, 187, 106], DARK_BACKGROUND],
    ['no theme', channels(defaults.CORRECT_WITH_ICON), WHITE],
  ])('keeps the correct-icon Done check at 3:1 or more under %s', (_, check, background) => {
    expect(contrast(check, mixOver(editorToolbar(), background))).toBeGreaterThanOrEqual(3);
    expect(contrast(check, background)).toBeGreaterThanOrEqual(3);
  });

  it('keeps operator keys a distinct hue from number keys under the dark preset', () => {
    const [key, operator] = [keypadButton, keypadButtonOperator].map((f) => mixOver(f(), DARK_BACKGROUND));
    expect(operator[0] - operator[2]).toBeGreaterThan(0);
    expect(key[2] - key[0]).toBeGreaterThan(0);
  });

  it('lets a host keypad token win over the mix', () => {
    expect(keypadButton()).toMatch(/^var\(--pie-keypad-button, color-mix\(/);
    expect(keypadButtonHover()).toMatch(/^var\(--pie-keypad-button-hover, color-mix\(/);
  });
});

// pie-players schemes whose ink sits close to the key fills, plus the extremes.
const schemes = [
  ['no theme', [0, 0, 0], WHITE],
  ['grey-on-light-grey', [74, 74, 74], [235, 235, 235]],
  ['purple-on-light-green', [142, 36, 100], [204, 232, 212]],
  ['light-gray-on-dark-gray', [224, 224, 224], [51, 51, 51]],
  ['yellow-on-navy', [255, 255, 85], [51, 80, 138]],
  ['the dark preset', DARK_INK, DARK_BACKGROUND],
] as const;

describe('keypad key ink', () => {
  it('reads --pie-text', () => {
    expect(keypadInk()).toMatch(/^rgb\(from var\(--pie-text, black\) /);
  });

  it.each(schemes)('keeps key labels at 4.5:1 or more on every key fill under %s', (_, text, background) => {
    const ink = shadeInk(keypadInk(), [...text]);
    for (const [, fill] of fills.slice(0, 4)) {
      expect(contrast(ink, mixOver(fill(), [...background]))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(schemes.slice(3))('passes the %s ink unchanged', (_, text) => {
    expect(shadeInk(keypadInk(), [...text])).toEqual([...text]);
  });
});

const hex = (rgb: RGB) => `#${rgb.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
const luminanceOrder = (a: RGB, b: RGB) => Math.sign(a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));

// Text, background and fixed-hue collapse: 0% in the Base Themes, 100% in every colour scheme.
const themes = [
  ['no theme', undefined, undefined, undefined],
  ['the light base theme', 'black', '#ffffff', '0%'],
  ['the light preset', '#1a202c', '#ffffff', '0%'],
  ['the dark base theme', '#ffffff', '#000000', '0%'],
  ['the dark preset', '#e2e8f0', '#1a202c', '0%'],
  ['black-on-white', '#000000', '#ffffff', '100%'],
  ['white-on-black', '#ffffff', '#000000', '100%'],
  ['rose-on-green', '#3d0022', '#ccffcc', '100%'],
  ['yellow-on-blue', '#ffff00', '#000066', '100%'],
  ['black-on-rose', '#000000', '#ffccdd', '100%'],
  ['light-gray-on-dark-gray', '#e0e0e0', '#333333', '100%'],
  ['grey-on-light-grey', '#4a4a4a', '#ebebeb', '100%'],
  ['purple-on-light-green', '#8e2464', '#cce8d4', '100%'],
  ['black-on-violet', '#000000', '#d4a9de', '100%'],
  ['yellow-on-navy', '#ffff55', '#33508a', '100%'],
] as const;

const paintUnder = ([, text, background, collapse]: (typeof themes)[number]) => {
  const vars: Record<string, string> = {};
  if (text) vars['--pie-text'] = text;
  if (background) vars['--pie-background'] = background;
  if (collapse) vars['--pie-fixed-hue-collapse'] = collapse;
  const toolbar = paint(editorToolbar(), vars);
  return { text: paint(text ?? defaults.TEXT, {}), toolbar, ink: paint(editorToolbarInk(), vars), pressed: paint(editorToolbarPressed(), vars) };
};

const designed = themes.slice(0, 3);
const themed = themes.slice(3);

describe('editor toolbar buttons', () => {
  it('read --pie-text and --pie-fixed-hue-collapse', () => {
    for (const helper of [editorToolbarInk, editorToolbarPressed]) {
      expect(helper()).toContain('var(--pie-text, black)');
      expect(helper()).toContain('var(--pie-fixed-hue-collapse, 0%)');
    }
  });

  it.each(designed)('paint the design ink and pressed fill under %s', (...theme) => {
    const { ink, pressed } = paintUnder(theme);
    expect(hex(ink)).toBe(defaults.EDITOR_TOOLBAR_INK.toLowerCase());
    expect(hex(pressed)).toBe(defaults.EDITOR_TOOLBAR_PRESSED.toLowerCase());
  });

  it.each(themed)('paint with the text under %s', (...theme) => {
    const { text, ink } = paintUnder(theme);
    expect(ink).toEqual(text);
  });

  it.each(themed)('press a button a quarter of the text into the toolbar under %s', (...theme) => {
    const { text, toolbar, pressed } = paintUnder(theme);
    for (const [i, c] of pressed.entries()) {
      expect(Math.abs(c - (text[i] * 0.25 + toolbar[i] * 0.75))).toBeLessThanOrEqual(1);
    }
  });

  it.each(themes)('keep a pressed fill on the far side of the toolbar from the page under %s', (...theme) => {
    const { toolbar, pressed } = paintUnder(theme);
    const page = paint(theme[2] ?? defaults.WHITE);
    expect(luminanceOrder(pressed, toolbar)).toBe(luminanceOrder(toolbar, page) || -1);
  });

  it.each(themes)('keep the ink at 4.5:1 on the toolbar and 3:1 on a pressed button under %s', (...theme) => {
    const { toolbar, ink, pressed } = paintUnder(theme);
    expect(contrast(ink, toolbar)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(ink, pressed)).toBeGreaterThanOrEqual(3);
  });

  it('press over the toolbar fill it is given', () => {
    const fill = 'var(--editable-html-toolbar-bg, #efefef)';
    expect(editorToolbarPressed(fill)).toContain(fill);
    expect(hex(paint(editorToolbarPressed(fill), { '--editable-html-toolbar-bg': '#e0e0e0' }))).toBe('#b3b7c5');
  });
});
