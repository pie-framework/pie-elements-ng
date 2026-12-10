import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';

// MathJax loads off a CDN and has no bearing on a blank's size.
vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { default: DragInTheBlank } = await import('../drag-in-the-blank');

// happy-dom lays nothing out, so every blank measures 0 wide, as one rendered inside a hidden
// (display: none) container does: Quiz Engine renders an item that way before it shows it. A keyboard
// drag still needs a box for each blank and for the pool to move between them.
const box = (left: number, top: number, width: number, height: number) =>
  ({ x: left, y: top, left, top, width, height, right: left + width, bottom: top + height, toJSON: () => ({}) }) as DOMRect;
const blankBoxes: Record<string, DOMRect> = { 'Blank 1': box(100, 0, 60, 24), 'Blank 2': box(300, 0, 60, 24) };
const poolBox = box(0, 200, 600, 300);
const tileBox = box(10, 210, 90, 32);
const OVERLAY = '[style*="position: fixed"]';

const boxOf = (node: Element): DOMRect => {
  const lifted = document.activeElement;

  if (node.closest(OVERLAY) && lifted && lifted !== document.body && !lifted.closest(OVERLAY)) return boxOf(lifted);

  const blank = node.closest('[aria-label^="Blank "]')?.getAttribute('aria-label') ?? '';
  const named = Object.keys(blankBoxes).find((name) => blank.startsWith(name));

  if (named) return blankBoxes[named];
  if (node.closest('[aria-label^="Answer choice:"]')) return tileBox;

  return node.matches('.board') || node.querySelector('.board') ? poolBox : tileBox;
};

describe('a blank a keyboard move holds a choice over', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return boxOf(this);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  const tick = (ms: number) =>
    act(() => {
      vi.advanceTimersByTime(ms);
    });

  // dnd-kit listens on the document once a drag is live, and only from the tick after it starts.
  const press = (code: string) => {
    act(() => {
      fireEvent.keyDown(document.activeElement as HTMLElement, { code, key: code });
    });
    tick(10);
  };

  // Picks up alpha from the pool and moves it over the first blank; returns that blank's chip.
  const holdOverFirstBlank = () => {
    const { container } = render(
      <DragInTheBlank
        markup="One {{0}} two {{1}}"
        choices={[
          { id: 'a', value: 'alpha' },
          { id: 'b', value: 'beta' },
        ]}
        language="en-US"
        value={{}}
        onChange={vi.fn()}
      />,
    );
    (container.querySelector('.board [aria-label="Answer choice: alpha"]') as HTMLElement).focus();
    press('Enter');
    tick(400);
    press('Tab');
    tick(400);

    return container.querySelector('[aria-label^="Blank 1"] .MuiChip-root') as HTMLElement;
  };

  it('keeps its own size when it measured 0 wide, as a blank rendered hidden does', () => {
    const chip = holdOverFirstBlank();

    expect(chip).toHaveClass('over');
    expect(getComputedStyle(chip).minWidth).toBe('90px');
    expect(getComputedStyle(chip).minHeight).toBe('32px');
  });

  it('keeps the size it measured before the drag, so it does not flicker', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('MuiChip-root') ? 120 : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('MuiChip-root') ? 40 : 0;
    });

    const chip = holdOverFirstBlank();

    expect(chip).toHaveClass('over');
    expect(chip.style.width).toBe('120px');
    expect(chip.style.height).toBe('40px');
  });
});
