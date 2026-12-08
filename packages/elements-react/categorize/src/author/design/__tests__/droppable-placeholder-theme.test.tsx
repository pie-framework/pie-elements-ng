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
  // The page ink, not --pie-disabled-text: only the ink holds 4.5:1 on the drag-over fill too.
  it('takes the scheme text colour', () => {
    expect(hintColour({ '--pie-text': '#e0e0e0', '--pie-disabled-text': '#a3a3a3' } as CSSProperties)).toBe('#e0e0e0');
  });

  it('falls back to black with no scheme', () => {
    expect(hintColour({})).toBe('black');
  });
});
