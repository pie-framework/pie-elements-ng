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
});
