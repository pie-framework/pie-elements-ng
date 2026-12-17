import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

// MathJax loads off a CDN and has no bearing on the names.
vi.mock('@pie-element/shared-math-rendering-mathjax', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  renderMath: () => {},
}));

const { default: DragInTheBlank } = await import('../drag-in-the-blank');

// Choices that are images without alt text, as Star's spelling items have them (PIE-1800), and one with.
const props = {
  markup: 'Spell it: {{0}} {{1}}',
  choices: [
    { id: '0', value: '<img height="45" src="https://assets.example.com/image/svg xml/ed25797a-50ed" width="45">' },
    { id: '1', value: '<img height="45" src="https://assets.example.com/image/svg xml/e4db2d83-0cb5" width="45">' },
    { id: '2', value: '<img alt="the letter c" src="https://assets.example.com/image/svg xml/20df2f28-7e98">' },
  ],
  value: {},
  language: 'en-US',
};

const images = (container: HTMLElement) => [...container.querySelectorAll('img')];

describe('drag-in-the-blank choices that are images without alt text (PIE-1800)', () => {
  it('names each tile by its position, and leaves its image for the screen reader to skip', () => {
    const { container } = render(<DragInTheBlank {...props} onChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Answer choice: Answer 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Answer choice: Answer 2' })).toBeInTheDocument();
    // An image with alt text names its tile as before, and keeps it.
    expect(screen.getByRole('button', { name: 'Answer choice: the letter c' })).toBeInTheDocument();
    expect(images(container).map((image) => image.getAttribute('alt'))).toEqual(['', '', 'the letter c']);
  });

  it('names a placed one by the same position, in its blank and as the blank holds it', () => {
    const { container } = render(<DragInTheBlank {...props} value={{ 0: '1' }} onChange={vi.fn()} />);

    expect(screen.getByRole('group', { name: 'Blank 1 contains the answer choice Answer 2 end of answer choice' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Answer choice: Answer 2 in blank 1' })).toBeInTheDocument();
    // The pool keeps its numbers once a choice has left it.
    expect(screen.getByRole('button', { name: 'Answer choice: Answer 1' })).toBeInTheDocument();
    expect(images(container).every((image) => image.hasAttribute('alt'))).toBe(true);
  });

  it('is announced by the name its tile has', () => {
    render(<DragInTheBlank {...props} onChange={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: Answer 1' }));

    expect(screen.getByText('Selected answer choice Answer 1. Use TAB to choose a blank.')).toBeInTheDocument();
  });

  it('keeps the image silent once the item is disabled, and names its tile by position as its content would', () => {
    const { container } = render(<DragInTheBlank {...props} value={{ 0: '1' }} disabled onChange={vi.fn()} />);

    // Two in the pool and the one in the blank.
    expect(images(container).map((image) => image.getAttribute('alt')).sort()).toEqual(['', '', 'the letter c']);
    // A disabled tile is named by its content: the image's alt text, or for one without it its position.
    expect(screen.getByRole('button', { name: 'Answer 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'the letter c' })).not.toHaveAttribute('aria-label');
    expect(screen.getByRole('group', { name: 'Blank 1 contains the answer choice Answer 2 end of answer choice' })).toBeInTheDocument();
  });
});
