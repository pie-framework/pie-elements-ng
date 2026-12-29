import { render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Ticks } from '../ticks';

const renderTicks = (major: number) => {
  const onChange = vi.fn();
  render(
    <Ticks
      ticks={{ minor: 0.5, major, tickIntervalType: 'Fraction', fractionTick: '1/2' }}
      minorLimits={{ min: 0.1, max: 1 }}
      minorValues={{ fraction: ['1/2'], decimal: [0.5] }}
      majorValues={{ fraction: ['1/2', '1', '3/2', '2'], decimal: [0.5, 1, 1.5, 2] }}
      onChange={onChange}
    />,
  );
  return onChange;
};

/** The Label Interval field, the last text input of the form. */
const labelInterval = () => screen.getAllByRole('textbox').at(-1) as HTMLInputElement;

// The field snaps a value missing from the offered intervals to the nearest one and reports that
// as a change, so a wrongly formatted interval shows as a change on open.
describe('number-line author label interval with fraction ticks', () => {
  it('opens on a whole-number interval without reporting a change', () => {
    const onChange = renderTicks(2);
    expect(labelInterval().value).toBe('2');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('opens on a fractional interval without reporting a change', () => {
    const onChange = renderTicks(1.5);
    expect(labelInterval().value).toBe('3/2');
    expect(onChange).not.toHaveBeenCalled();
  });
});
