import React from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';

import Root from '../root';
import { create as createGraphProps } from '../graph-props';

const axis = { min: 0, max: 10, step: 1 };
const graphProps = createGraphProps(axis, axis, { width: 200, height: 200 }, () => null);

describe('plot root under touch', () => {
  // With `none` here, a swipe anywhere on a charting or graphing graph did not scroll the page, and
  // a pinch over it did not zoom it (PIE-1420). The handles claim their own touches.
  it('leaves a swipe or a pinch over the graph to the page', () => {
    const { container } = render(
      <Root graphProps={graphProps}>
        <g />
      </Root>,
    );

    expect(getComputedStyle(container.firstElementChild as HTMLElement).touchAction).toBe('manipulation');
  });
});
