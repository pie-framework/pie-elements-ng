import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';

import { ChoiceInput } from '../choice-input';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const Choice = ChoiceInput as unknown as React.ComponentType<Record<string, unknown>>;

// The THEMING.md focus chain, and the keyboard ring ahead of it for a control on its own fill.
const FOCUS_RING =
  'var(--pie-focus-outline, var(--pie-button-focus-outline, var(--pie-focus-checked-border, #1565C0)))';
const KEYBOARD_RING = FOCUS_RING.replace(/^/, 'var(--pie-focus-keyboard-outline, ') + ')';

const emittedCss = () => [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n');

describe('multiple-choice choice focus ring', () => {
  it.each(['radio', 'checkbox'])('draws the %s focus outline on the keyboard ring and its hover ring on the focus chain', (choiceMode) => {
    render(
      <Choice
        choiceMode={choiceMode}
        displayKey="A"
        label="Choice A"
        value="a"
        checked={false}
        disabled={false}
        onChange={() => {}}
      />,
    );

    const rules = emittedCss().split('}');
    const focus = rules.filter((r) => r.includes('.Mui-focusVisible') && r.includes('outline:2px'));
    const hover = rules.filter((r) => r.includes(':hover:not(.Mui-disabled) svg{'));

    expect(focus.length).toBeGreaterThan(0);
    expect(hover.length).toBeGreaterThan(0);
    for (const rule of focus) {
      expect(rule).toContain(`outline:2px solid ${KEYBOARD_RING};`);
      // The band in the state's text colour, transparent outside a state.
      expect(rule).toContain('box-shadow:inset 0 0 0 2px var(--mc-state-color, transparent);');
    }
    for (const rule of hover) expect(rule).toContain(`box-shadow:0px 0px 0px 2px ${FOCUS_RING};`);
    // The retired fixed ring and its unregistered hook.
    expect(emittedCss()).not.toMatch(/2B87FF|keyboard-focus-indicator/i);
  });

  // A control on a page-coloured surface keeps the contrast its theme measures on any state fill.
  it.each([
    ['radio', '>span:not(.MuiTouchRipple-root){', '50%'],
    ['checkbox', '>svg{', '4px'],
  ])('paints the %s icon on a page-coloured surface', (choiceMode, selector, radius) => {
    render(
      <Choice
        choiceMode={choiceMode}
        displayKey="A"
        label="Choice A"
        value="a"
        checked
        disabled={false}
        onChange={() => {}}
      />,
    );

    const surface = emittedCss()
      .split('}')
      .find((r) => r.includes(selector));

    expect(surface).toContain('background-color:var(--pie-background,');
    expect(surface).toContain(`border-radius:${radius}`);
  });
});
