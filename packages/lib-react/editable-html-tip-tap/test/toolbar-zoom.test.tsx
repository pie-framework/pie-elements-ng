import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';

// MathJax loads off a CDN and has no bearing on the toolbar.
vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));
// The response areas' node views have no bearing on the toolbar either.
vi.mock('../src/components/respArea/DragInTheBlank/DragInTheBlank.js', () => ({ default: () => null }));
vi.mock('../src/components/respArea/ExplicitConstructedResponse.js', () => ({ default: () => null }));

const { EditableHtml } = await import('../src/components/EditableHtml');
const { default: CustomToolbarWrapper } = await import('../src/extensions/custom-toolbar-wrapper');

const sizes = ['outerWidth', 'innerWidth', 'devicePixelRatio'] as const;
const original = sizes.map((key) => Object.getOwnPropertyDescriptor(window, key));

/** The window as a 1280px-wide browser window shows it at `factor` zoom on a standard screen. */
function zoomTo(factor: number, innerWidth = 1280 / factor, devicePixelRatio = factor) {
  const values = { outerWidth: 1280, innerWidth, devicePixelRatio };
  for (const key of sizes) {
    Object.defineProperty(window, key, { configurable: true, value: values[key] });
  }
  act(() => {
    window.dispatchEvent(new Event('resize'));
  });
}

afterEach(() => {
  sizes.forEach((key, i) => {
    const descriptor = original[i];
    if (descriptor) Object.defineProperty(window, key, descriptor);
    else delete (window as unknown as Record<string, unknown>)[key];
  });
});

const editor = () => <EditableHtml markup="<p>Hello</p>" onChange={vi.fn()} activePlugins={['bold', 'italic']} />;

const toolbarZoom = async () => {
  await waitFor(() => screen.getByRole('textbox'));
  return (document.querySelector('.pie-toolbar') as HTMLElement).style.zoom;
};

// PIE-1866: at 400% zoom a full-size toolbar takes the room the text needs.
describe('editing toolbar under browser zoom', () => {
  it('grows with the page up to 200%', async () => {
    zoomTo(2);
    render(editor());

    expect(await toolbarZoom()).toBe('');
  });

  it('holds its 200% size past 200%', async () => {
    zoomTo(4);
    render(editor());

    expect(await toolbarZoom()).toBe('0.5');
  });

  it('follows the zoom as it changes', async () => {
    render(editor());
    expect(await toolbarZoom()).toBe('');

    zoomTo(4);
    expect(await toolbarZoom()).toBe('0.5');

    zoomTo(1);
    expect(await toolbarZoom()).toBe('');
  });

  it('keeps its full size in a frame narrower than the window', async () => {
    zoomTo(1, 320, 1);
    render(editor());

    expect(await toolbarZoom()).toBe('');
  });

  it('holds the toolbar a selected image or response area shows at its 200% size', () => {
    zoomTo(4);
    const { container } = render(
      <CustomToolbarWrapper toolbarOpts={{ minWidth: 'auto' }} style={{ top: -40 }} deletable>
        <span>tools</span>
      </CustomToolbarWrapper>,
    );
    const bar = container.querySelector('.pie-toolbar') as HTMLElement;

    expect(bar.style.zoom).toBe('0.5');
    expect(bar.style.top).toBe('-40px');
    expect(bar.style.minWidth).toBe('auto');
  });
});
