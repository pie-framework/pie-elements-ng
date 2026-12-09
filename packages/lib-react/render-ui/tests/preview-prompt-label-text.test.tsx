/**
 * A `.prompt-label` is a flex column. iPad Safari paints no read-aloud highlights on bare text
 * there, so its top-level text runs sit in spans; other prompts keep their markup as authored.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { PreviewPrompt } = await import('../src/preview-prompt');

let root: Root | undefined;

function mount(props: Record<string, unknown>) {
  const host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root?.render(React.createElement(PreviewPrompt as any, props)));
  return host.querySelector('.preview-prompt') as HTMLElement;
}

afterEach(() => {
  act(() => root?.unmount());
  document.body.innerHTML = '';
  root = undefined;
});

describe('PreviewPrompt label text', () => {
  it('wraps bare text of a prompt-label', () => {
    const label = mount({ className: 'prompt-label', tagName: 'span', prompt: 'Paris' });
    expect(label.innerHTML).toBe('<span class="prompt-label-text">Paris</span>');
  });

  it('leaves the top-level paragraphs of a prompt-label as they are', () => {
    const label = mount({ className: 'prompt-label', tagName: 'span', prompt: '<p>a</p><p>b</p>' });
    expect(label.innerHTML).toBe('<p>a</p><p>b</p>');
  });

  it('leaves other prompts unwrapped', () => {
    expect(mount({ prompt: 'Which city?' }).innerHTML).toBe('Which city?');
  });
});
