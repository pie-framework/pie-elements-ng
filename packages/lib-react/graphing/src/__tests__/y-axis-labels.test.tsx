import React from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';

import GraphWithControls from '../graph-with-controls';
import { yAxisLabelsOverhang } from '../axis/axes';
import { tickLabelWidth, yLabelsReach } from '../utils';
import { createGraphProps } from '@pie-lib/plot';

// as delivery renders it: read-only labels, all empty
type AxisSettings = { min: number; max: number; step: number; labelStep?: number };

const renderGraph = (domain: AxisSettings, range: AxisSettings) =>
  render(
    <GraphWithControls
      domain={domain}
      range={range}
      size={{ width: 300, height: 300 }}
      labels={{ top: '', left: '', right: '', bottom: '' }}
      disabledLabels
      toolbarTools={['point']}
      marks={[]}
      onChangeMarks={() => {}}
    />,
  ).container;

// the y-axis is the one whose ticks are horizontal
const yAxisLabels = (container: HTMLElement) => {
  const yAxis = [...container.querySelectorAll('.visx-axis')].find((axis) => {
    const tick = axis.querySelector('.visx-axis-tick line');

    return tick && tick.getAttribute('y1') === tick.getAttribute('y2');
  });

  return [...(yAxis?.querySelectorAll('.visx-axis-tick text') || [])].filter((text) => text.textContent);
};

// visx draws each label in its own svg, offset by the label's dx, at the tick's end
const anchors = (labels: Element[]) =>
  new Set(
    labels.map((text) =>
      [text.getAttribute('text-anchor'), text.getAttribute('x'), text.parentElement?.getAttribute('x')].join(' '),
    ),
  );

describe('y-axis labels', () => {
  it('right-aligns labels of any width or sign at one place', () => {
    const labels = yAxisLabels(
      renderGraph({ min: -5, max: 5, step: 1, labelStep: 1 }, { min: -1000, max: 1000, step: 100, labelStep: 500 }),
    );

    expect(labels.map((text) => text.textContent)).toEqual(expect.arrayContaining(['-1000', '-500', '500', '1000']));
    expect(anchors(labels)).toEqual(new Set(['end -10 -3']));
  });

  it('keeps labels left to right in a right-to-left item, so end-anchoring still ends them at the tick', () => {
    const labels = yAxisLabels(
      renderGraph({ min: -5, max: 5, step: 1, labelStep: 1 }, { min: -5, max: 5, step: 1, labelStep: 1 }),
    );

    expect(labels.length).toBeGreaterThan(0);
    expect(labels.every((text) => (text as SVGTextElement).style.direction === 'ltr')).toBe(true);
  });

  it('right-aligns decimal labels at the same place', () => {
    const labels = yAxisLabels(
      renderGraph({ min: -5, max: 5, step: 1, labelStep: 1 }, { min: -1, max: 1, step: 0.5, labelStep: 0.5 }),
    );

    expect(labels.map((text) => text.textContent)).toEqual(expect.arrayContaining(['-0.5', '0.5', '1']));
    expect(anchors(labels)).toEqual(new Set(['end -10 -3']));
  });

  it('widens the graph for long labels on an axis pinned to the left edge', () => {
    const width = (range: AxisSettings) => {
      const container = renderGraph({ min: 0, max: 10, step: 1, labelStep: 1 }, range);
      const plot = [...container.querySelectorAll('svg')].find((svg) => svg.querySelector('.visx-axis'));

      return Number(plot?.getAttribute('width'));
    };

    const short = width({ min: 0, max: 10, step: 1, labelStep: 1 });

    expect(width({ min: 0, max: 100, step: 10, labelStep: 50 })).toBe(short);
    expect(width({ min: -10000, max: 10000, step: 1000, labelStep: 5000 })).toBeGreaterThan(short);
  });
});

describe('y-axis label room', () => {
  it('estimates width from the characters a label shows', () => {
    expect(tickLabelWidth(1000)).toBeGreaterThan(tickLabelWidth(100));
    expect(tickLabelWidth(-5)).toBeGreaterThan(tickLabelWidth(5));
    expect(tickLabelWidth(0.5)).toBeGreaterThan(tickLabelWidth(5));
    expect(tickLabelWidth(0.5)).toBeLessThan(tickLabelWidth(505));
  });

  it('reaches as far as the tick, the gap and the widest label', () => {
    expect(yLabelsReach([5, -10000, 100])).toBe(13 + tickLabelWidth(-10000));
    expect(yLabelsReach([])).toBe(13);
  });

  it('measures the reach from the plot edge, so an axis inside the plot needs no room', () => {
    const size = { width: 400, height: 400 };
    const range = { min: 0, max: 5000, step: 500, labelStep: 1000 };
    const pinned = createGraphProps({ min: 0, max: 10, step: 1 }, range, size, () => null);
    const centred = createGraphProps({ min: -10, max: 10, step: 1 }, range, size, () => null);

    expect(yAxisLabelsOverhang(pinned)).toBe(13 + tickLabelWidth(5000));
    expect(yAxisLabelsOverhang(centred)).toBeLessThan(0);
  });
});
