import React from 'react';
import type { CSSProperties } from 'react';
import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DndContext } from '@dnd-kit/core';

import PossibleResponse from '../possible-response';

// A dark palette that sets --pie-background and --pie-text but not --pie-white.
const DARK = {
  '--pie-background': '#1a202c',
  '--pie-text': '#e2e8f0',
  '--pie-white': '#ffffff',
} as CSSProperties;

const renderTile = (vars: CSSProperties) => {
  render(
    <div style={vars}>
      <DndContext>
        <PossibleResponse canDrag data={{ id: 'a1', value: 'Mercury' }} />
      </DndContext>
    </div>,
  );
  return getComputedStyle(screen.getByText('Mercury').closest('.textAnswerChoiceStyle') as HTMLElement);
};

describe('image-cloze-association possible response', () => {
  it('sits on the theme background in the theme text colour', () => {
    const tile = renderTile(DARK);

    expect(tile.backgroundColor).toBe('#1a202c');
    expect(tile.color).toBe('#e2e8f0');
  });

  it('stays white with black text when no theme is applied', () => {
    const tile = renderTile({});

    expect(tile.backgroundColor).toBe('#ffffff');
    expect(tile.color).toBe('black');
  });

  it.each([
    ['an image', '<img src="smiley.png" alt="Smiley">', 'rgba(0, 0, 0, 0)'],
    ['text', 'Mercury', '#1a202c'],
  ])('with answerChoiceTransparency paints behind %s only what keeps it readable', (_, value, expected) => {
    const { container } = render(
      <div style={DARK}>
        <DndContext>
          <PossibleResponse canDrag answerChoiceTransparency data={{ id: 'a1', value }} />
        </DndContext>
      </div>,
    );
    const content = container.querySelector('[data-answer-masking-content]') as HTMLElement;
    const background = getComputedStyle(content).backgroundColor;

    expect(background || 'rgba(0, 0, 0, 0)').toBe(expected);
  });

  // The choices pool leaves `touch-action` alone so the page scrolls and zooms over it
  // (@pie-lib/drag's placeholder.test.tsx); only a tile a finger can drag claims the touch.
  it.each([
    [true, 'none'],
    [false, 'auto'],
  ])('with canDrag=%s sets touch-action %s', (canDrag, expected) => {
    render(
      <DndContext>
        <PossibleResponse canDrag={canDrag} data={{ id: 'a1', value: 'Mercury' }} />
      </DndContext>,
    );
    const tile = screen.getByText('Mercury').closest('.textAnswerChoiceStyle') as HTMLElement;

    expect(getComputedStyle(tile).touchAction).toBe(expected);
  });

  it('keeps its text unselectable after a touch only while a finger can drag it', () => {
    const tile = (canDrag: boolean) => (
      <DndContext>
        <PossibleResponse canDrag={canDrag} data={{ id: 'a1', value: 'Mercury' }} />
      </DndContext>
    );
    const { rerender } = render(tile(true));
    const node = screen.getByText('Mercury').closest('.textAnswerChoiceStyle') as HTMLElement;

    fireEvent.pointerDown(node, { pointerType: 'touch' });
    expect(getComputedStyle(node).userSelect).toBe('none');

    fireEvent.pointerDown(node, { pointerType: 'mouse' });
    expect(getComputedStyle(node).userSelect).not.toBe('none');

    fireEvent.pointerDown(node, { pointerType: 'touch' });
    rerender(tile(false));
    expect(getComputedStyle(node).userSelect).not.toBe('none');
  });

  it('leaves a touch alone, so the browser still sends the click that selects it', () => {
    render(
      <DndContext>
        <PossibleResponse canDrag data={{ id: 'a1', value: 'Mercury' }} />
      </DndContext>,
    );

    expect(fireEvent.touchStart(screen.getByText('Mercury'))).toBe(true); // not default-prevented
  });
});
