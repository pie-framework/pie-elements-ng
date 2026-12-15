import React from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';

import GraphWithControls from '../graph-with-controls';

type Axis = { min: number; max: number; step: number };

const graph = (domain: Axis, range: Axis, size = { width: 500, height: 500 }) => (
  <GraphWithControls
    domain={domain}
    range={range}
    size={size}
    labels={{}}
    toolbarTools={['point', 'segment']}
    marks={[
      { type: 'point', x: domain.min + domain.step * 4, y: range.min + range.step * 4 },
      { type: 'segment', from: { x: domain.min, y: range.min }, to: { x: domain.max, y: range.max } },
    ]}
    onChangeMarks={() => {}}
  />
);

// the invisible circle around each point that takes its clicks and touches, and the point drawn inside it
const hitRadii = (root: HTMLElement) =>
  [...root.querySelectorAll<SVGCircleElement>('circle')]
    .filter((circle) => circle.style.fill === 'transparent')
    .map((circle) => Number(circle.getAttribute('r')));

const pointRadii = (root: HTMLElement) =>
  [...root.querySelectorAll<SVGCircleElement>('circle')]
    .filter((circle) => circle.style.fill !== 'transparent' && circle.getAttribute('r'))
    .map((circle) => Number(circle.getAttribute('r')));

describe('the click area around a point', () => {
  it('stops halfway to the next grid line, so a click meant for the next intersection is not taken (PIE-1804)', () => {
    // 0 to 20 with a 0.5 grid interval on 500px: grid lines 12.5px apart, so the area stops at 6.25px
    const { container } = render(graph({ min: 0, max: 20, step: 0.5 }, { min: 0, max: 20, step: 0.5 }));
    const radii = hitRadii(container);

    // the point and both ends of the segment
    expect(radii).toHaveLength(3);
    radii.forEach((r) => expect(r).toBeCloseTo(6.25));
  });

  it('uses the closer of the two axes when their grid lines are spaced differently (E718050)', () => {
    // x grid lines are 18.5px apart and y grid lines 15.9px apart, so the area stops at 7.9px
    const { container } = render(graph({ min: -0.1, max: 1.25, step: 0.05 }, { min: -50, max: 1525, step: 50 }));

    hitRadii(container).forEach((r) => expect(r).toBeCloseTo(500 / 31.5 / 2));
  });

  it('stays three times the point where the grid has room for it', () => {
    // grid lines 50px apart
    const { container } = render(graph({ min: -5, max: 5, step: 1 }, { min: -5, max: 5, step: 1 }));

    hitRadii(container).forEach((r) => expect(r).toBe(21));
  });

  it('never gets smaller than the point itself', () => {
    // grid lines 5px apart, closer than the point is wide
    const { container } = render(graph({ min: 0, max: 100, step: 1 }, { min: 0, max: 100, step: 1 }));
    const smallest = Math.max(...pointRadii(container));

    hitRadii(container).forEach((r) => expect(r).toBe(smallest));
  });
});
