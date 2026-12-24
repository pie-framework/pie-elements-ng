import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

// MathJax loads off a CDN and has no bearing on the toolbar.
vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));
// The response areas' node views have no bearing on the toolbar either.
vi.mock('../src/components/respArea/DragInTheBlank/DragInTheBlank.js', () => ({ default: () => null }));
vi.mock('../src/components/respArea/ExplicitConstructedResponse.js', () => ({ default: () => null }));

const { EditableHtml } = await import('../src/components/EditableHtml');
const { default: CustomPopper } = await import('../src/components/characters/custom-popper');

const sizes = ['outerWidth', 'innerWidth', 'devicePixelRatio'] as const;
const original = sizes.map((key) => Object.getOwnPropertyDescriptor(window, key));

/** The window as a 1280px-wide browser window shows it at `factor` zoom on a standard screen. */
function zoomTo(factor: number) {
  const values = { outerWidth: 1280, innerWidth: 1280 / factor, devicePixelRatio: factor };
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

const hover = (el: Element) =>
  act(() => {
    el.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));
  });

const tooltip = () => document.querySelector<HTMLElement>('[data-pie-tooltip]');

/** An editor with its toolbar open, as it is while the text has focus. */
async function openToolbar() {
  render(
    <EditableHtml markup="<p>Hello</p>" onChange={vi.fn()} activePlugins={['bold', 'italic', 'undo']} />,
  );
  const box = await waitFor(() => screen.getByRole('textbox'));
  act(() => box.focus());
  const toolbar = document.querySelector('.pie-toolbar') as HTMLElement;
  await waitFor(() => expect(toolbar.hasAttribute('inert')).toBe(false));
  return toolbar;
}

const button = (toolbar: HTMLElement, name: string) =>
  toolbar.querySelector(`button[aria-label="${name}"]`) as HTMLButtonElement;

// PIE-1867: a `title` tooltip is drawn by the browser at one size, whatever the zoom.
describe('editing toolbar tooltips', () => {
  it('shows a button’s name in the toolbar, where the toolbar’s zoom reaches it', async () => {
    const toolbar = await openToolbar();

    hover(button(toolbar, 'Bold'));

    await waitFor(() => expect(tooltip()?.textContent).toBe('Bold'));
    expect(tooltip()?.parentElement).toBe(toolbar);
    expect(tooltip()?.getAttribute('aria-hidden')).toBe('true');
    expect(toolbar.querySelectorAll('[title]')).toHaveLength(0);
  });

  it('shows the name of a disabled button', async () => {
    const toolbar = await openToolbar();
    expect(button(toolbar, 'Undo').disabled).toBe(true);

    hover(button(toolbar, 'Undo'));

    await waitFor(() => expect(tooltip()?.textContent).toBe('Undo'));
  });

  it('holds its 200% size past 200%, with the toolbar', async () => {
    zoomTo(4);
    const toolbar = await openToolbar();

    hover(button(toolbar, 'Italic'));

    await waitFor(() => expect(tooltip()?.textContent).toBe('Italic'));
    expect(toolbar.style.zoom).toBe('0.5');
    expect(toolbar.contains(tooltip())).toBe(true);
  });

  // The picker opens below the toolbar, where the tooltips of the buttons above it would cover its keys.
  it('opens none while a character picker is open', async () => {
    render(
      <EditableHtml
        markup="<p>Hello</p>"
        onChange={vi.fn()}
        activePlugins={['bold', 'languageCharacters']}
        languageCharactersProps={[{ language: 'spanish' }]}
      />,
    );
    const box = await waitFor(() => screen.getByRole('textbox'));
    act(() => box.focus());
    const toolbar = document.querySelector('.pie-toolbar') as HTMLElement;
    await waitFor(() => expect(toolbar.hasAttribute('inert')).toBe(false));
    const opener = button(toolbar, 'Spanish characters (ñ)');
    expect(opener.getAttribute('aria-expanded')).toBe('false');

    act(() => {
      fireEvent.click(opener, { detail: 1 });
    });
    const picker = await waitFor(() => {
      const el = document.querySelector<HTMLElement>('.insert-character-dialog');
      expect(el).not.toBeNull();
      return el as HTMLElement;
    });
    expect(opener.getAttribute('aria-expanded')).toBe('true');
    expect(opener.getAttribute('aria-controls')).toBe(picker.id);

    hover(button(toolbar, 'Bold'));
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(tooltip()).toBeNull();

    act(() => {
      fireEvent.keyDown(opener, { key: 'Escape' });
    });
    await waitFor(() => expect(document.querySelector('.insert-character-dialog')).toBeNull());
    expect(opener.getAttribute('aria-expanded')).toBe('false');
    expect(opener.hasAttribute('aria-controls')).toBe(false);

    hover(button(toolbar, 'Bold'));
    await waitFor(() => expect(tooltip()?.textContent).toBe('Bold'));
  });

  it('does not open while the toolbar is hidden', async () => {
    render(<EditableHtml markup="<p>Hello</p>" onChange={vi.fn()} activePlugins={['bold']} />);
    await waitFor(() => screen.getByRole('textbox'));
    const toolbar = document.querySelector('.pie-toolbar') as HTMLElement;
    expect(toolbar.hasAttribute('inert')).toBe(true);

    hover(button(toolbar, 'Bold'));
    await new Promise((resolve) => setTimeout(resolve, 400));

    expect(tooltip()).toBeNull();
  });
});

describe('special character preview', () => {
  const preview = (zoom: number) => {
    zoomTo(zoom);
    const anchor = document.createElement('button');
    document.body.append(anchor);
    render(<CustomPopper anchorEl={anchor}>é</CustomPopper>);
    return document.querySelector('#mouse-over-popover > div') as HTMLElement;
  };

  it('grows with the page up to 200%', () => {
    expect(preview(2).style.zoom).toBe('');
  });

  it('holds its 200% size past 200%', () => {
    expect(preview(4).style.zoom).toBe('0.5');
  });

  // A white fill with no colour of its own took the page's text colour, light in a dark scheme.
  it('draws the theme’s text on the theme’s background', () => {
    const root = document.documentElement.style;
    root.setProperty('--pie-background', 'rgb(20, 20, 20)');
    root.setProperty('--pie-text', 'rgb(240, 240, 240)');
    try {
      const style = getComputedStyle(preview(1));

      expect(style.backgroundColor).toBe('rgb(20, 20, 20)');
      expect(style.color).toBe('rgb(240, 240, 240)');
    } finally {
      root.removeProperty('--pie-background');
      root.removeProperty('--pie-text');
    }
  });
});
