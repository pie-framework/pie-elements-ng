import React from 'react';
import type { CSSProperties } from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';

import PlaceHolder from '../placeholder';

// The dark preset redefines --pie-background, --pie-text and --pie-border-dark but keeps --pie-white and --pie-black absolute.
const DARK = {
  '--pie-background': '#1a202c',
  '--pie-text': '#e2e8f0',
  '--pie-border-dark': '#9E9E9E',
  '--pie-white': '#ffffff',
  '--pie-black': '#000000',
} as CSSProperties;

const renderSlot = (vars: CSSProperties, props: Record<string, unknown> = {}) => {
  const { container } = render(
    <div style={vars}>
      <PlaceHolder {...props}>
        <span>1</span>
      </PlaceHolder>
    </div>,
  );
  return getComputedStyle(container.querySelector('.placeholder') as HTMLElement);
};

describe('PlaceHolder', () => {
  it('paints an answer slot on the theme background with a border-dark border', () => {
    const slot = renderSlot(DARK);

    expect(slot.backgroundColor).toBe('#1a202c');
    expect(slot.borderTopColor).toBe('#9E9E9E');
  });

  it('keeps a disabled slot on the theme background', () => {
    expect(renderSlot(DARK, { disabled: true }).backgroundColor).toBe('#1a202c');
  });

  it('stays white with the default dark border when no theme is applied', () => {
    const slot = renderSlot({});

    expect(slot.backgroundColor).toBe('#ffffff');
    expect(slot.borderTopColor).toBe('#66686A');
  });

  // placement-ordering's vacated source slot is a `choice` placeholder; it must light up under a
  // dragged tile exactly as a `target` one does.
  it('shows the hover state of a response area on a source slot a tile is dragged over', () => {
    const target = renderSlot({}, { type: 'target', isOver: true });
    const source = renderSlot({}, { type: 'choice', isOver: true });

    expect(source.backgroundColor).toBe(target.backgroundColor);
    expect(source.borderTopColor).toBe(target.borderTopColor);
    expect(source.backgroundColor).not.toBe(renderSlot({}, { type: 'choice' }).backgroundColor);
  });

  // The choices in a pool claim a touch themselves, so on the pool a swipe must scroll the page and
  // a pinch zoom it: categorize's board, and match-list's, drag-in-the-blank's and
  // image-cloze-association's.
  it.each([
    ['categorize', 'categorizeBoard', { isCategorize: true }],
    ['match-list, drag-in-the-blank and image-cloze-association', 'board', {}],
  ])('leaves touch gestures on the choices board of %s to the page', (_name, className, props) => {
    const { container } = render(
      <PlaceHolder choiceBoard {...props}>
        <span>1</span>
      </PlaceHolder>,
    );
    const board = container.querySelector(`.${className}`) as HTMLElement;

    expect(board).not.toBeNull();
    expect(getComputedStyle(board).touchAction).not.toBe('none');
  });
});
