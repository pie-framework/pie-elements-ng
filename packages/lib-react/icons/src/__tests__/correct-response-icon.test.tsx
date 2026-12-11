import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';

import CorrectResponse from '../correct-response-icon';

describe('CorrectResponse icon', () => {
  it.each([true, false])('is decorative when open is %s', (open) => {
    const { container } = render(<CorrectResponse open={open} />);
    const svg = container.querySelector('svg');

    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('focusable', 'false');
  });

  it('leaves the name of the control around it to the label', () => {
    render(
      <button type="button">
        <CorrectResponse open />
        <CorrectResponse />
        Show correct answer
      </button>,
    );

    expect(screen.getByRole('button')).toHaveAccessibleName('Show correct answer');
  });
});

// PIE-1572: the drop shadow under the icon follows the theme's shadow colour over the page.
describe('CorrectResponse icon shadow', () => {
  // Only the closed icon casts one.
  it('paints its shadow from --pie-shadow over the page', () => {
    const { container } = render(<CorrectResponse open={false} />);
    const painted = [...container.querySelectorAll('path')].map((path) => path.getAttribute('style') ?? '');
    const shadows = painted.filter((style) => style.includes('--pie-shadow'));

    expect(shadows.length).toBeGreaterThan(0);
    for (const style of shadows) expect(style).toContain('var(--pie-background, #fff)');
    expect(painted.join(' ')).not.toMatch(/#(D0CAC5|E6E3E0|B3ABA4|CDC7C2)/i);
  });
});
