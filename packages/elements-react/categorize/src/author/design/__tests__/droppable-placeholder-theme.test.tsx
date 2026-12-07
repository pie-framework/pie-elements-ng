import React from 'react';
import type { CSSProperties } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { DndContext } from '@dnd-kit/core';
import { ThemeProvider } from '@mui/material/styles';
import { defaultTheme } from '@pie-lib/test-utils';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: vi.fn() }));

const { default: DroppablePlaceHolder } = await import('../categories/droppable-placeholder');

const hintColour = (vars: CSSProperties) => {
  render(
    <div style={vars}>
      <ThemeProvider theme={defaultTheme}>
        <DndContext>
          <DroppablePlaceHolder categoryId="c1" choices={[]} />
        </DndContext>
      </ThemeProvider>
    </div>,
  );
  return getComputedStyle(screen.getByText('Drag your correct answers here')).color;
};

afterEach(cleanup);

describe('categorize empty category hint', () => {
  // It once read `rgba(#000, 0.4)`, which is invalid CSS, so the text took whatever it inherited.
  it('takes the scheme disabled-text colour', () => {
    expect(hintColour({ '--pie-disabled-text': '#a3a3a3' } as CSSProperties)).toBe('#a3a3a3');
  });

  it('falls back to a readable grey with no scheme', () => {
    expect(hintColour({})).toBe('#545454');
  });
});
