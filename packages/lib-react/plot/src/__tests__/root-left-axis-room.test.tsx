import React from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';

import Root from '../root';
import { create as createGraphProps } from '../graph-props';

const axis = { min: 0, max: 10, step: 1 };
const graphProps = createGraphProps(axis, axis, { width: 200, height: 200 }, () => null);

// as the graphs render it: empty labels and no placeholders unless a test gives them
const noLabels = { top: '', left: '', right: '', bottom: '' };
const svgWidth = (props: Record<string, unknown>) => {
  const { container } = render(
    <Root graphProps={graphProps} labels={noLabels} labelsPlaceholders={{}} ariaLabel="Graph" {...props}>
      <g />
    </Root>,
  );

  return Number(container.querySelector('svg[role="group"]')?.getAttribute('width'));
};

// 200px of plot between 48px paddings
const plain = 296;

describe('room for the left axis labels', () => {
  it('keeps the default padding when the graph does not say how far its labels reach', () => {
    expect(svgWidth({})).toBe(plain);
  });

  it('widens the padding only by what the labels need past the border clearance', () => {
    expect(svgWidth({ leftAxisReach: 20 })).toBe(plain);
    expect(svgWidth({ leftAxisReach: 44 })).toBe(plain);
    expect(svgWidth({ leftAxisReach: 50 })).toBe(plain + 6);
    expect(svgWidth({ leftAxisReach: 44.5 })).toBe(plain + 1);
  });

  it('keeps the labels clear of an editable left label', () => {
    const editable = { showLabels: true, labelsPlaceholders: { left: 'Left' } };

    // 70px paddings on both sides; the editor takes 40px of the left one, and 4px stay clear
    expect(svgWidth({ ...editable, leftAxisReach: 26 })).toBe(340);
    expect(svgWidth({ ...editable, leftAxisReach: 37 })).toBe(340 + 11);
  });

  it('keeps the labels clear of a read-only left label, which is narrower', () => {
    const readOnly = { showLabels: true, disabledLabels: true, labels: { ...noLabels, left: 'Distance' } };

    // 70px left padding, of which the label takes 30px
    expect(svgWidth({ ...readOnly, leftAxisReach: 36 })).toBe(318);
    expect(svgWidth({ ...readOnly, leftAxisReach: 37 })).toBe(318 + 1);
  });

  it('gives a hidden read-only left label no room', () => {
    expect(svgWidth({ showLabels: true, disabledLabels: true, leftAxisReach: 44 })).toBe(plain);
  });
});
