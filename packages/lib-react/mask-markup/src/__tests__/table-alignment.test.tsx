import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { withMask } = await import('../with-mask');

const Blanks = withMask('blank', () => () => undefined);

const alignOf = (markup: string, selector: string) => {
  const { container } = render(<Blanks markup={markup} value={{}} onChange={vi.fn()} />);
  return getComputedStyle(container.querySelector(selector) as HTMLElement).textAlign;
};

// Table text reads left (PD-3687) unless the table or a row sets its own alignment (PIE-1847).
describe('Mask table alignment', () => {
  it('centres the cells of a table that asks for it', () => {
    expect(alignOf('<table style="text-align: center"><tbody><tr><td>a</td></tr></tbody></table>', 'td')).toBe(
      'center',
    );
  });

  it('aligns the cells of a row that asks for it', () => {
    expect(alignOf('<table><tbody><tr style="text-align: right"><td>a</td></tr></tbody></table>', 'td')).toBe('right');
  });

  it('reads left in a table that sets no alignment, whatever is around it', () => {
    expect(
      alignOf('<div style="text-align: center"><table><tbody><tr><th>a</th></tr></tbody></table></div>', 'th'),
    ).toBe('left');
  });
});
