import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';

// MathJax loads off a CDN and has no bearing on the announcements.
vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { default: DragInTheBlank } = await import('../drag-in-the-blank');

// A screen reader in browse mode can send Enter to the page as a click alone: no key event reaches dnd-kit's
// keyboard sensor, so no drag starts and the choice is selected by the click path. That path says and does
// what a keyboard drag does (PIE-1022 rows 9 to 12, 17, 18).
const props = {
  markup: 'One {{0}} two {{1}}',
  choices: [
    { id: 'a', value: 'alpha' },
    { id: 'b', value: 'beta' },
  ],
  value: {},
  language: 'en-US',
};

const regionOf = (text: string | RegExp) => screen.getByText(text).closest('[role="status"]');

describe('a choice selected by click', () => {
  it('is cancelled by Escape, which says it is no longer selected', () => {
    const onChange = vi.fn();

    render(<DragInTheBlank {...props} onChange={onChange} />);
    const tile = screen.getByRole('button', { name: 'Answer choice: alpha' });
    tile.focus();
    fireEvent.click(tile);

    fireEvent.keyDown(document.activeElement as HTMLElement, { code: 'Escape', key: 'Escape' });

    expect(regionOf('Answer choice alpha is no longer selected. Use TAB to move to an answer choice.')).toHaveAttribute(
      'aria-live',
      'assertive',
    );

    // Nothing is selected any more, so a blank has nothing to take.
    fireEvent.click(screen.getByRole('button', { name: 'Blank 2 is empty' }));

    expect(onChange).not.toHaveBeenCalled();
  });

  it('is kept when another item ends its drag with a made-up Escape on the page', () => {
    const onChange = vi.fn();

    render(<DragInTheBlank {...props} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: alpha' }));

    // What match-list and placement-ordering send after a click placement.
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true, cancelable: true }));
    });

    expect(screen.queryByText(/is no longer selected/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Blank 1 is empty' }));

    expect(onChange).toHaveBeenCalledWith({ 0: 'a' });
  });

  it('is kept when Escape is pressed outside the item', () => {
    const onChange = vi.fn();
    const outside = document.createElement('button');
    document.body.appendChild(outside);

    render(<DragInTheBlank {...props} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: alpha' }));
    fireEvent.keyDown(outside, { code: 'Escape', key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Blank 1 is empty' }));

    expect(onChange).toHaveBeenCalledWith({ 0: 'a' });
    outside.remove();
  });

  it('is cancelled by an Escape the student presses with focus on the page', () => {
    const onChange = vi.fn();

    render(<DragInTheBlank {...props} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: alpha' }));

    const escape = new KeyboardEvent('keydown', { code: 'Escape', bubbles: true, cancelable: true });
    Object.defineProperty(escape, 'isTrusted', { value: true });
    act(() => {
      document.body.dispatchEvent(escape);
    });

    expect(screen.getByText(/alpha is no longer selected/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Blank 1 is empty' }));

    expect(onChange).not.toHaveBeenCalled();
  });

  it('has a blank that takes focus say what Enter will do there', () => {
    render(<DragInTheBlank {...props} onChange={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: alpha' }));

    act(() => screen.getByRole('button', { name: 'Blank 2 is empty' }).focus());

    expect(
      regionOf('Selected blank 2. Press ENTER to move selected answer choice alpha here or TAB to move to a different blank.'),
    ).toHaveAttribute('aria-live', 'assertive');
  });

  it('has Enter on a filled blank put the selected choice there, as the blank says', () => {
    const onChange = vi.fn();

    render(<DragInTheBlank {...props} value={{ 0: 'a' }} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: beta' }));

    const filled = document.querySelector('[data-pie-blank-id="0"] [tabindex="0"]') as HTMLElement;
    act(() => filled.focus());
    fireEvent.keyDown(filled, { code: 'Enter', key: 'Enter' });

    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ 0: 'b' }));
  });

  it('leaves Enter to dnd-kit on a filled blank the answer eliminator blocks', () => {
    const onChange = vi.fn();

    render(<DragInTheBlank {...props} value={{ 0: 'a' }} eliminatedChoices={['placed:0']} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: beta' }));

    const filled = document.querySelector('[data-pie-blank-id="0"] [tabindex]') as HTMLElement;
    const event = new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter', bubbles: true, cancelable: true });
    act(() => {
      filled.dispatchEvent(event);
    });

    expect(onChange).not.toHaveBeenCalled();
  });

  it('draws the selected choice in the theme\'s selected pair, not the primary tint', () => {
    render(<DragInTheBlank {...props} onChange={vi.fn()} />);
    const tile = screen.getByRole('button', { name: 'Answer choice: alpha' });
    const chip = () => tile.querySelector('.MuiChip-root') as HTMLElement;
    const css = () => [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n');
    const rule = () => css().split('}').filter((r) => r.includes(`.${[...chip().classList].find((c) => c.startsWith('css-'))}`)).join('}');

    expect(rule()).not.toContain('--pie-choice-selected-bg');
    fireEvent.click(tile);

    expect(rule()).toContain('--pie-choice-selected-bg');
    expect(rule()).toContain('--pie-choice-selected-color');
    expect(rule()).not.toContain('--pie-primary-light');
  });

  it('shows the pool\'s hidden tab stop by an outline on the pool while it has focus', () => {
    render(<DragInTheBlank {...props} onChange={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: alpha' }));
    const stop = screen.getByRole('button', { name: /^Press ENTER to leave selected answer choice unplaced/ });
    const pool = stop.parentElement as HTMLElement;

    expect(pool.style.outline).toBe('');
    act(() => stop.focus());
    expect(pool.style.outline).toContain('--pie-button-focus-outline');
    act(() => stop.blur());
    expect(pool.style.outline).toBe('');
  });

  it('leaves a blank that takes focus quiet while nothing is selected', () => {
    const { container } = render(<DragInTheBlank {...props} onChange={vi.fn()} />);

    act(() => screen.getByRole('button', { name: 'Blank 2 is empty' }).focus());

    expect(container.textContent).not.toContain('Selected blank');
  });

  it('leaves a blank quiet when a pointer, not a key, gave it focus', () => {
    const { container } = render(<DragInTheBlank {...props} onChange={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: alpha' }));
    const blank = screen.getByRole('button', { name: 'Blank 2 is empty' });

    fireEvent.mouseDown(blank);
    act(() => blank.focus());

    expect(container.textContent).not.toContain('Selected blank');
  });

  describe('and the choice pool', () => {
    const UNPLACED = 'Press ENTER to leave selected answer choice unplaced or TAB to move to a blank. Selected answer choice: alpha';

    it('is a tab stop that says what Enter does there, once a choice from the pool is selected', () => {
      render(<DragInTheBlank {...props} onChange={vi.fn()} />);

      expect(screen.queryByRole('button', { name: UNPLACED })).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Answer choice: alpha' }));

      expect(screen.getByRole('button', { name: UNPLACED })).toHaveAttribute('tabindex', '0');
    });

    it('takes a placed answer back to the pool with Enter, and says so', () => {
      const onChange = vi.fn();

      render(<DragInTheBlank {...props} value={{ 0: 'a' }} onChange={onChange} />);
      fireEvent.click(screen.getByRole('button', { name: 'Answer choice: alpha in blank 1' }));

      const stop = screen.getByRole('button', {
        name: 'Press ENTER to remove selected answer choice from blank 1 or TAB to move to a different blank. Selected answer choice: alpha',
      });
      fireEvent.keyDown(stop, { code: 'Enter', key: 'Enter' });

      expect(onChange).toHaveBeenCalledWith({});
      expect(regionOf(/^Removed answer choice alpha from blank 1\./)).toHaveAttribute('aria-live', 'assertive');
    });

    it('lets Space leave a choice from the pool unplaced, and says it is no longer selected', () => {
      const onChange = vi.fn();

      render(<DragInTheBlank {...props} onChange={onChange} />);
      fireEvent.click(screen.getByRole('button', { name: 'Answer choice: alpha' }));

      fireEvent.keyDown(screen.getByRole('button', { name: UNPLACED }), { code: 'Space', key: ' ' });

      expect(onChange).not.toHaveBeenCalled();
      expect(regionOf('Answer choice alpha is no longer selected. Use TAB to move to an answer choice.')).toBeTruthy();
    });

    it('stays where focus is once it has been used, so focus is not dropped to the page', () => {
      render(<DragInTheBlank {...props} onChange={vi.fn()} />);
      fireEvent.click(screen.getByRole('button', { name: 'Answer choice: alpha' }));
      const stop = screen.getByRole('button', { name: UNPLACED });
      act(() => stop.focus());

      fireEvent.keyDown(stop, { code: 'Enter', key: 'Enter' });

      const END = 'End of available answer choices. Use TAB to move to an answer choice.';
      expect(document.activeElement).not.toBe(document.body);
      expect(document.activeElement).toHaveAttribute('aria-label', END);

      // It goes once focus does, so it is no tab stop when nothing is selected.
      act(() => (document.activeElement as HTMLElement).blur());

      expect(screen.queryByRole('button', { name: END })).not.toBeInTheDocument();
    });
  });
});
