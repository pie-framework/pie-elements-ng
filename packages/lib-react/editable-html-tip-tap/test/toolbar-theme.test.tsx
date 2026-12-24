import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

// MathJax loads off a CDN and has no bearing on the toolbar.
vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { EditableHtml } = await import('../src/components/EditableHtml');
const { TOOLBAR_BACKGROUND, TOOLBAR_PRESSED_FILL, TOOLBAR_PRESSED_RING } = await import('../src/constants');
const { Button } = await import('../src/components/common/toolbar-buttons');

describe('EditableHtml toolbar fill', () => {
  it("takes the host's override first, then mixes into the theme background", () => {
    expect(TOOLBAR_BACKGROUND).toMatch(
      /^var\(--editable-html-toolbar-bg, color-mix\(in srgb, .+, var\(--pie-background, #ffffff\)\)\)$/,
    );
  });

  // happy-dom does not resolve color-mix, so read the rule emotion emits.
  it('fills the formatting toolbar', async () => {
    render(<EditableHtml markup="" onChange={vi.fn()} activePlugins={['bold']} />);
    await waitFor(() => screen.getByRole('textbox'));

    const css = [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n');
    const rule = css.split('}').find((r) => r.includes(' .toolbar{'));
    expect(rule).toContain(`background:${TOOLBAR_BACKGROUND};`);
  });
});

// happy-dom resolves neither color-mix nor forced colours, so read the rules emotion emits.
describe('EditableHtml pressed toolbar buttons', () => {
  const PRESSED = '[aria-pressed="true"]';
  const HIGHLIGHT = 'background:Highlight;color:HighlightText;';

  /** The emitted rules, with the forced-colours ones apart. */
  const rules = () => {
    const css = [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n');
    const parse = (text: string) =>
      [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector.trim(), body }));
    const forced = [...css.matchAll(/@media \(forced-colors: active\)\{((?:[^{}]*\{[^{}]*\})*)\}/g)];
    return {
      plain: parse(css.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*\}/g, '')),
      forced: forced.flatMap(([, inner]) => parse(inner)),
    };
  };
  const body = (list: { selector: string; body: string }[], selector: RegExp) =>
    list.find((rule) => selector.test(rule.selector))?.body;

  const iconButton = /^\.css-\w+ \.toolbarButton\[aria-pressed="true"\]$/;
  const textOption = /^\.css-\w+ \.toolbarDisclosureList \.toolbarButton\[aria-pressed="true"\]$/;

  it('fills a pressed button and rings it inside its rollover ring', async () => {
    render(<EditableHtml markup="" onChange={vi.fn()} activePlugins={['bold']} />);
    await waitFor(() => screen.getByRole('textbox'));

    expect(body(rules().plain, iconButton)).toBe(
      `background:${TOOLBAR_PRESSED_FILL};box-shadow:${TOOLBAR_PRESSED_RING};border-radius:4px;`,
    );
  });

  // Text on the pressed fill is under 4.5:1.
  it('rings a pressed text option, such as a language, without the fill', async () => {
    render(<EditableHtml markup="" onChange={vi.fn()} activePlugins={['bold']} />);
    await waitFor(() => screen.getByRole('textbox'));

    expect(body(rules().plain, textOption)).toBe('background:none;');
  });

  it('rings the image toolbar’s pressed text button without the fill', () => {
    render(
      <>
        <Button active onClick={vi.fn()} ariaLabel="Left">
          Left
        </Button>
        <Button active={false} onClick={vi.fn()} ariaLabel="Right">
          Right
        </Button>
      </>,
    );
    const [on, off] = ['Left', 'Right'].map((name) => screen.getByRole('button', { name }));
    const own = (el: HTMLElement) => new RegExp(`^\\.${el.className.match(/css-\w+/)?.[0]}$`);

    expect(on.getAttribute('aria-pressed')).toBe('true');
    expect(body(rules().plain, own(on))).toContain(`box-shadow:${TOOLBAR_PRESSED_RING};border-radius:4px;`);
    expect(body(rules().plain, own(on))).not.toContain(TOOLBAR_PRESSED_FILL);
    expect(off.getAttribute('aria-pressed')).toBe('false');
    expect(body(rules().plain, own(off))).not.toContain('box-shadow');
  });

  it('gives every pressed button the system highlight in high-contrast mode', async () => {
    render(<EditableHtml markup="" onChange={vi.fn()} activePlugins={['bold']} />);
    await waitFor(() => screen.getByRole('textbox'));
    render(
      <Button active onClick={vi.fn()} ariaLabel="Left">
        Left
      </Button>,
    );
    const image = screen.getByRole('button', { name: 'Left' });
    const { forced } = rules();

    expect(body(forced, iconButton)).toBe(HIGHLIGHT);
    expect(body(forced, textOption)).toBe(HIGHLIGHT);
    expect(body(forced, new RegExp(`^\\.${image.className.match(/css-\w+/)?.[0]}$`))).toBe(HIGHLIGHT);
  });
});
