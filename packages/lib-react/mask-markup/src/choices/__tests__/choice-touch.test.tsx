import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DndContext } from '@dnd-kit/core';

// MathJax loads off a CDN and has no bearing on the token's styles.
vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { default: Choice } = await import('../choice');

const CHOICE = { id: '0', value: 'Mona practices for the game.' };

/** The token dnd-kit's listeners are on: the chip itself takes no pointer events. */
const renderToken = (props = {}) => {
  render(
    <DndContext>
      <Choice choice={CHOICE} instanceId="dib" {...props} />
    </DndContext>,
  );
  return (screen.getByText(CHOICE.value).closest('.MuiChip-root') as HTMLElement).parentElement as HTMLElement;
};

// The choices board leaves `touch-action` alone so the page scrolls and zooms over it
// (@pie-lib/drag's placeholder.test.tsx); a finger drag holds only because the choice claims the touch.
describe('drag-in-the-blank choice touch', () => {
  it('claims a touch for the drag', () => {
    expect(getComputedStyle(renderToken()).touchAction).toBe('none');
  });

  it('leaves a touch to the page when disabled, since it cannot be dragged', () => {
    expect(getComputedStyle(renderToken({ disabled: true })).touchAction).toBe('auto');
  });
});
