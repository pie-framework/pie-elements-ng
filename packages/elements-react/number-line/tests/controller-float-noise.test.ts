// Controllers also run server-side, so these run without a DOM.
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { outcome } from '../src/controller/index.js';

// What 17 * 0.1 and 24 * 0.1 come to in floating point: positions no student can plot (DD-14447).
const X17 = 1.7000000000000002;
const X24 = 2.4000000000000004;

const question = (correctResponse: object[]) =>
  ({
    correctResponse,
    graph: {
      domain: { min: 0, max: 3 },
      ticks: { minor: 0.1, major: 0.5, tickIntervalType: 'Decimal' },
      availableTypes: { PF: true, LFF: true, RFP: true },
      maxNumberOfPoints: 3,
      width: 500,
    },
  }) as any;

const score = async (key: object[], answer: object[]) =>
  (await outcome(question(key), { answer } as any, { mode: 'evaluate' } as any)).score;

// The number line already compares positions to within 0.0005, so it needs no change for PIE-1841.
describe('a correct answer whose positions carry floating-point noise', () => {
  it('scores a point', async () => {
    expect(await score([{ type: 'point', pointType: 'full', domainPosition: X17 }], [
      { type: 'point', pointType: 'full', domainPosition: 1.7 },
    ])).toBe(1);
  });

  it('scores a line', async () => {
    const key = { type: 'line', domainPosition: X17, size: 0.7000000000000002, leftPoint: 'full', rightPoint: 'full' };

    expect(await score([key], [{ ...key, domainPosition: 1.7, size: 0.7 }])).toBe(1);
  });

  it('scores a ray', async () => {
    const key = { type: 'ray', domainPosition: X24, pointType: 'full', direction: 'positive' };

    expect(await score([key], [{ ...key, domainPosition: 2.4 }])).toBe(1);
  });

  it('still scores the neighbouring tick as wrong', async () => {
    expect(await score([{ type: 'point', pointType: 'full', domainPosition: X17 }], [
      { type: 'point', pointType: 'full', domainPosition: 1.6 },
    ])).toBe(0);
  });
});
