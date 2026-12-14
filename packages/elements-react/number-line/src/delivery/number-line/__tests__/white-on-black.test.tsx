import { render } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: vi.fn() }));

import { NumberLine } from '../index';

const Line = NumberLine as unknown as React.ComponentType<Record<string, unknown>>;

describe('number line white_on_black contrast mode', () => {
  // Nothing reads the mode's other legacy hooks; only the correct-answer toggle label does.
  it('sets only the toggle label hook on its black fill', () => {
    render(
      <Line
        model={{
          disabled: false,
          colorContrast: 'white_on_black',
          graph: {
            domain: { min: 0, max: 10 },
            ticks: { major: 1, minor: 1 },
            arrows: { left: true, right: true },
            width: 600,
          },
        }}
        answer={[]}
        onMoveElement={vi.fn()}
        onDeleteElements={vi.fn()}
        onAddElement={vi.fn()}
        onUndoElement={vi.fn()}
        onClearElements={vi.fn()}
      />,
    );

    const css = [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n');
    expect(css).toContain('--correct-answer-toggle-label-color:white;');
    for (const hook of ['--tick-color', '--line-stroke', '--arrow-color', '--point-stroke', '--point-fill']) {
      expect(css, hook).not.toContain(`${hook}:`);
    }
  });
});
