/**
 * Prompt table text reads left (PD-3687), but a table or a row that sets its own alignment
 * keeps it: the cells inherit it (PIE-1847).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { PreviewPrompt } = await import('../src/preview-prompt');

let root: Root | undefined;

function mount(prompt: string) {
  const host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root?.render(React.createElement(PreviewPrompt as any, { prompt })));
  return host;
}

const alignOf = (host: HTMLElement, selector: string) =>
  getComputedStyle(host.querySelector(selector) as HTMLElement).textAlign;

afterEach(() => {
  act(() => root?.unmount());
  document.body.innerHTML = '';
  root = undefined;
});

describe('prompt table alignment', () => {
  it('centres the cells of a table that asks for it', () => {
    const host = mount(
      '<table style="text-align: center"><thead><tr><th>Time</th></tr></thead><tbody><tr><td>9 am</td></tr></tbody></table>',
    );

    expect(alignOf(host, 'th')).toBe('center');
    expect(alignOf(host, 'td')).toBe('center');
  });

  it('aligns the cells of a row that asks for it', () => {
    const host = mount(
      '<table><tbody><tr style="text-align: right"><td>a</td></tr><tr><td class="other">b</td></tr></tbody></table>',
    );

    expect(alignOf(host, 'td')).toBe('right');
    expect(alignOf(host, 'td.other')).toBe('left');
  });

  it('keeps a cell its own alignment', () => {
    const host = mount('<table style="text-align: center"><tbody><tr><td style="text-align: right">a</td></tr></tbody></table>');

    expect(alignOf(host, 'td')).toBe('right');
  });

  it('reads left in a table that sets no alignment, whatever is around it', () => {
    const host = mount(
      '<div style="text-align: center"><table><thead><tr><th>Time</th></tr></thead><tbody><tr><td>9 am</td></tr></tbody></table></div>',
    );

    expect(alignOf(host, 'th')).toBe('left');
    expect(alignOf(host, 'td')).toBe('left');
  });
});
