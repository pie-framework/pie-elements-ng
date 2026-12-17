// Controllers also run server-side, so these run without a DOM.
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { outcome } from '../src/controller/index.js';

// Modelled on correct answers found in production for PIE-1841, with made-up values: positions
// that carry the noise of adding the tick step again and again. The number line compares
// positions to within 0.0005, so it scores them.
const question = {
  graph: {
    maxNumberOfPoints: 4,
    ticks: { major: 1, minor: 0.1 },
    domain: { min: 0, max: 3 },
    width: 550,
    height: 300,
    arrows: { left: true, right: true },
    initialElements: [],
    initialType: 'PF',
    availableTypes: { PF: true },
  },
  correctResponse: [
    { pointType: 'full', type: 'point', domainPosition: 1.7000000000000004 },
    { pointType: 'full', type: 'point', domainPosition: 0.30000000000000004 },
    { pointType: 'full', type: 'point', domainPosition: 1.0999999999999999 },
    { pointType: 'full', type: 'point', domainPosition: 2.600000000000001 },
  ],
} as any;

const points = (...positions: number[]) =>
  positions.map((domainPosition) => ({ pointType: 'full', type: 'point', domainPosition }));

const score = async (answer: object[]) =>
  (await outcome(question, { answer } as any, { mode: 'evaluate' } as any)).score;

describe('positions summed from the tick step', () => {
  it('scores the positions the student plotted', async () => {
    expect(await score(points(0.3, 1.1, 1.7, 2.6))).toBe(1);
  });

  it('still scores a neighbouring tick as wrong', async () => {
    expect(await score(points(0.3, 1.1, 1.7, 2.5))).toBeLessThan(1);
  });
});
