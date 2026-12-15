import React from 'react';
import type { CSSProperties } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';

// MathJax loads off a CDN and has no bearing on the editor's code styles.
vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { EditableHtml } = await import('../src/components/EditableHtml');

const DARK = {
  '--pie-text': '#e2e8f0',
  '--pie-secondary-background': '#2d3748',
  '--pie-background-dark': '#0f1419',
} as CSSProperties;

const mount = async () => {
  const view = render(
    <div style={DARK}>
      <EditableHtml markup="<p>a <code>x</code></p><pre><code>y</code></pre>" onChange={vi.fn()} />
    </div>,
  );
  await waitFor(() => screen.getByRole('textbox'));
  return view;
};

afterEach(cleanup);

describe('EditableHtml code styles', () => {
  it('writes no Tiptap template variables onto the document root', async () => {
    await mount();

    for (const name of ['--white', '--black', '--purple-light', '--gray-1', '--shadow']) {
      expect(document.documentElement.style.getPropertyValue(name), name).toBe('');
    }
  });

  it('draws inline code and code blocks in theme colours', async () => {
    const { container } = await mount();
    const inline = getComputedStyle(container.querySelector('p code') as HTMLElement);
    const block = getComputedStyle(container.querySelector('pre') as HTMLElement);

    expect(inline.color).toBe('#e2e8f0');
    expect(inline.backgroundColor).toBe('#2d3748');
    expect(block.color).toBe('#e2e8f0');
    expect(block.backgroundColor).toBe('#0f1419');
  });
});
