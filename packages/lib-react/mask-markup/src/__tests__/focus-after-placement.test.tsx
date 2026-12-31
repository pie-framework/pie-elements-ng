import React, { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

// MathJax loads off a CDN and has no bearing on focus.
vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { default: DragInTheBlank } = await import('../drag-in-the-blank');

const choices = [
  { id: 'a', value: 'alpha' },
  { id: 'b', value: 'beta' },
];

/** The element with the session it would get back from its host. */
const Host = ({
  initial = {},
  duplicates = false,
  delay = 0,
}: {
  initial?: Record<string, string>;
  duplicates?: boolean;
  /** How long the host takes to hand the session back, as a player saving it first would. */
  delay?: number;
}) => {
  const [value, setValue] = useState<Record<string, string>>(initial);
  const onChange = (next: Record<string, string>) => (delay ? setTimeout(() => setValue(next), delay) : setValue(next));

  return (
    <DragInTheBlank
      markup="One {{0}} two {{1}}"
      choices={choices}
      value={value}
      duplicates={duplicates}
      language="en-US"
      onChange={onChange}
    />
  );
};

const focused = () => document.activeElement as HTMLElement | null;

/** Selects `choice` by a click, then places it with a click on `target`, which takes focus first as ENTER on it would. */
const placeByClick = (choice: string | RegExp, target: string | RegExp) => {
  fireEvent.click(screen.getByRole('button', { name: choice }));
  const element = screen.getByRole('button', { name: target });

  act(() => element.focus());
  fireEvent.click(element);
};

// A placement left focus on the blank, which stops being a tab stop once the selection ends and was read as a
// "group" (PIE-1792). Focus goes to the tile that holds the choice instead.
describe('DragInTheBlank focus after a click placement', () => {
  it('moves focus to the choice placed in the blank', async () => {
    render(<Host />);

    placeByClick('Answer choice: alpha', 'Blank 1 is empty');

    await waitFor(() => expect(focused()?.getAttribute('aria-label')).toBe('Answer choice: alpha in blank 1'));
    expect(focused()?.getAttribute('role')).toBe('button');
  });

  it('moves focus to the choice placed in the blank when the host hands the session back late', async () => {
    render(<Host delay={300} />);

    placeByClick('Answer choice: alpha', 'Blank 1 is empty');

    await waitFor(() => expect(focused()?.getAttribute('aria-label')).toBe('Answer choice: alpha in blank 1'), {
      timeout: 2000,
    });
  });

  it('moves focus to the choice placed in the blank when choices are reusable', async () => {
    render(<Host duplicates />);

    placeByClick('Answer choice: alpha', 'Blank 2 is empty');

    await waitFor(() => expect(focused()?.getAttribute('aria-label')).toBe('Answer choice: alpha in blank 2'));
  });

  it('moves focus to the choice back in the pool after a removal', async () => {
    render(<Host initial={{ 0: 'a' }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: alpha in blank 1' }));
    // The pool is no tab stop, so this is a click on it, here on its closing text.
    fireEvent.click(screen.getByText(/^End of available answer choices/));

    await waitFor(() => expect(focused()?.getAttribute('aria-label')).toBe('Answer choice: alpha'));
  });

  it('hands a placement that moves nothing back to the tile it was made from', async () => {
    render(<Host />);

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: alpha' }));
    // The pool is no tab stop, so this is a click on it, here on its closing text.
    fireEvent.click(screen.getByText(/^End of available answer choices/));

    await waitFor(() => expect(focused()?.getAttribute('aria-label')).toBe('Answer choice: alpha'));
  });

  // A screen reader drops a live region that changes while focus moves, so the result follows the focus move.
  it('says the result once focus has moved, not as it moves', async () => {
    render(<Host />);

    placeByClick('Answer choice: alpha', 'Blank 1 is empty');

    expect(screen.queryByText(/^Placed answer choice alpha in blank 1/)).toBeNull();
    expect(await screen.findByText(/^Placed answer choice alpha in blank 1/, undefined, { timeout: 2000 })).toBeInTheDocument();
  });
});
