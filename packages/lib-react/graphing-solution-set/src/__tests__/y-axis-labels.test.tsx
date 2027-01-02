import React from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { createGraphProps } from '@pie-lib/plot';

import Graph from '../graph';
import { toolsArr } from '../tools/index';
import { yAxisLabelsOverhang } from '../axis/axes';
import { tickLabelWidth, yLabelsReach } from '../utils';

const size = { width: 300, height: 300 };

type AxisSettings = { min: number; max: number; step: number; labelStep?: number };

// as delivery renders it: read-only labels, all empty
const renderGraph = (domain: AxisSettings, range: AxisSettings) =>
  render(
    <Graph
      domain={domain}
      range={range}
      size={size}
      labels={{ top: '', left: '', right: '', bottom: '' }}
      disabledLabels
      tools={toolsArr}
      marks={[]}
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

const plotWidth = (container: HTMLElement) =>
  Number([...container.querySelectorAll('svg')].find((svg) => svg.querySelector('.visx-axis'))?.getAttribute('width'));

describe('graphing-solution-set y-axis labels', () => {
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

  it('widens the graph for long labels on an axis at the left edge', () => {
    const domain = { min: 0, max: 10, step: 1, labelStep: 1 };
    const short = plotWidth(renderGraph(domain, { min: 0, max: 10, step: 1, labelStep: 1 }));

    expect(plotWidth(renderGraph(domain, { min: 0, max: 100, step: 10, labelStep: 50 }))).toBe(short);
    expect(plotWidth(renderGraph(domain, { min: -10000, max: 10000, step: 1000, labelStep: 5000 }))).toBeGreaterThan(
      short,
    );
  });

  it('needs no room when there is no y-axis or it is inside the plot', () => {
    const range = { min: 0, max: 5000, step: 500, labelStep: 1000 };
    const graphProps = (domain: AxisSettings) => createGraphProps(domain, range, size, () => null);

    expect(yAxisLabelsOverhang(graphProps({ min: 0, max: 10, step: 1 }))).toBe(13 + tickLabelWidth(5000));
    expect(yAxisLabelsOverhang(graphProps({ min: -10, max: 10, step: 1 }))).toBeLessThan(0);
    expect(yAxisLabelsOverhang(graphProps({ min: 1, max: 10, step: 1 }))).toBe(0);
  });

  it('reaches as far as the tick, the gap and the widest label', () => {
    expect(yLabelsReach([5, -10000, 100])).toBe(13 + tickLabelWidth(-10000));
    expect(tickLabelWidth(-5)).toBeGreaterThan(tickLabelWidth(5));
  });
});
