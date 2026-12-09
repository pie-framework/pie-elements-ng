// @vitest-environment jsdom
/**
 * choicesPosition places the choices around the markup through the DOM order, never a reversed flex
 * direction, so the tab path, the reading order and text-to-speech follow what is on screen.
 */
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';

// MathJax loads off a CDN and has no bearing on the layout.
vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { default: DragInTheBlank } = await import('../drag-in-the-blank');

const layoutFor = (choicesPosition?: string) => {
  const { container } = render(
    <DragInTheBlank
      markup="<p>The cat {{0}} on the mat.</p>"
      choices={[{ id: '1', value: 'sat', label: 'sat' }]}
      value={{}}
      choicesPosition={choicesPosition}
      onChange={vi.fn()}
    />,
  );
  const root = container.firstElementChild as HTMLElement;
  const text = root.textContent ?? '';

  return {
    choicesFirst: text.indexOf('sat') < text.indexOf('The cat'),
    flexDirection: root.style.flexDirection,
  };
};

describe('DragInTheBlank choicesPosition', () => {
  it.each([
    ['above', true, 'column'],
    ['left', true, 'row'],
    ['below', false, 'column'],
    ['right', false, 'row'],
    // Below by default.
    [undefined, false, 'column'],
  ])('puts the choices %s the markup in the DOM as on screen', (position, choicesFirst, flexDirection) => {
    expect(layoutFor(position)).toEqual({ choicesFirst, flexDirection });
  });

  // Beside the choices the markup starts from a basis and may shrink to nothing, and the row wraps the
  // choices onto their own line once both no longer fit (PIE-1773). The layout itself is pinned by the
  // element demo's choicesPosition spec, in a real browser.
  it.each(['left', 'right'])('wraps the row and gives the markup a basis beside choices placed %s', (position) => {
    const { container } = render(
      <DragInTheBlank
        markup="<table><tbody><tr><td>The cat {{0}} on the mat.</td></tr></tbody></table>"
        choices={[{ id: '1', value: 'sat', label: 'sat' }]}
        value={{}}
        choicesPosition={position}
        onChange={vi.fn()}
      />,
    );
    const root = container.firstElementChild as HTMLElement;
    const mask = container.querySelector('table')?.closest('div') as HTMLElement;

    expect(mask.parentElement).toBe(root);
    expect(root.style.flexWrap).toBe('wrap');
    expect(mask.style.flex).toBe('1 1 16rem');
    expect(mask.style.minWidth).toMatch(/^0(px)?$/);
  });

  it.each(['above', 'below'])('leaves the markup its own size with choices placed %s', (position) => {
    const { container } = render(
      <DragInTheBlank
        markup="<table><tbody><tr><td>The cat {{0}} on the mat.</td></tr></tbody></table>"
        choices={[{ id: '1', value: 'sat', label: 'sat' }]}
        value={{}}
        choicesPosition={position}
        onChange={vi.fn()}
      />,
    );
    const mask = container.querySelector('table')?.closest('div') as HTMLElement;

    expect(mask.parentElement).toBe(container.firstElementChild);

    expect(mask.style.flex).toBe('');
  });
});
