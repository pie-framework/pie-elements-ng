import { describe, expect, it } from 'vitest';
import { daisyUiToPieTheme } from '../src/convert.js';

describe('daisyUiToPieTheme', () => {
  // pie-players' DaisyUI mapping: --pie-white is base-100 and --pie-black base-content.
  it('takes the page colour for white and the ink for black', () => {
    const pie = daisyUiToPieTheme({
      'base-100': '#1d232a',
      'base-content': '#a6adbb',
      primary: '#661ae6',
    });

    expect(pie.white).toBe('#1d232a');
    expect(pie.black).toBe('#a6adbb');
  });

  it('falls back to white and black when the theme gives neither', () => {
    const pie = daisyUiToPieTheme({ primary: '#661ae6' });

    expect(pie.white).toBe('#ffffff');
    expect(pie.black).toBe('#000000');
  });

  it('derives the surface, dimmed text and button tokens from the base colours', () => {
    const pie = daisyUiToPieTheme({
      'base-100': '#1d232a',
      'base-200': '#191e24',
      'base-300': '#15191e',
      'base-content': '#a6adbb',
      primary: '#661ae6',
    });

    expect(pie.surface).toBe('#191e24');
    // 85% of the ink over the page.
    expect(pie['disabled-text']).toBe('#9198a5');
    expect(pie).toMatchObject({
      'button-bg': '#1d232a',
      'button-hover-bg': '#191e24',
      'button-active-bg': '#15191e',
      'button-color': '#a6adbb',
      'button-hover-color': '#a6adbb',
      'button-border': '#a6adbb',
      'button-hover-border': '#a6adbb',
    });
    expect(pie['button-focus-outline']).toBe(pie['focus-checked-border']);
    expect(pie['focus-keyboard-outline']).toBe(pie['focus-checked-border']);
  });

  // Their readers fall back to the --pie-* roles derived above.
  it('sets no component colour hook', () => {
    const pie = daisyUiToPieTheme({
      'base-100': '#ffffff',
      'base-content': '#1f2937',
      primary: '#661ae6',
      success: '#36d399',
      error: '#f87272',
    });

    for (const hook of [
      'choice-input-color',
      'choice-input-selected-color',
      'choice-input-disabled-color',
      'feedback-correct-bg',
      'feedback-incorrect-bg',
      'annotation-pointer-border-color',
      'arrow-color',
      'tick-color',
      'line-stroke',
      'point-fill',
      'point-stroke',
      'correct-answer-toggle-label-color',
      'primary-text',
    ] as const) {
      expect(pie, hook).not.toHaveProperty(hook);
    }
  });
});
