// Controllers also run server-side, so these run without a DOM.
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { outcome } from '../src/controller/index.js';

// Modelled on correct answers found in production for PIE-1841 (DD-14447), with made-up axes and
// values that keep each pattern. The student answers are what the graph stores for a click on each
// grid point: the graph snaps a click to its tick values.

type Axis = { min: number; max: number; step: number; labelStep?: number };

const point = (x: number, y: number, extra: object = {}) => ({ type: 'point', x, y, ...extra });
const p = (x: number, y: number) => ({ x, y });

const item = (domain: Axis, range: Axis, answers: Record<string, object[]>) =>
  ({
    domain,
    range,
    answers: Object.fromEntries(Object.entries(answers).map(([name, marks]) => [name, { name, marks }])),
  }) as any;

const score = async (question: object, answer: object[]) =>
  (await outcome(question as any, { id: '1', answer } as any, { mode: 'evaluate' } as any)).score;

describe('keys stored with floating-point noise', () => {
  it('17 * 0.1 stored as 1.7000000000000002 among clean points', async () => {
    const question = item({ min: -0.2, max: 3, step: 0.1, labelStep: 0.5 }, { min: 0, max: 500, step: 10, labelStep: 50 }, {
      correctAnswer: [point(0.6, 120), point(1.7000000000000002, 260), point(1.2, 90), point(2.5, 310), point(2.5, 200)],
    });
    const answer = [point(0.6, 120), point(1.7, 260), point(1.2, 90), point(2.5, 310), point(2.5, 200)];

    expect(await score(question, answer)).toBe(1);
    expect(await score(question, [...answer.slice(0, 4), point(2.6, 200)])).toBeLessThan(1);
  });

  it('28 * 0.1 stored as 2.8000000000000003, with a coarse y axis', async () => {
    const question = item({ min: 0, max: 3.5, step: 0.1, labelStep: 0.5 }, { min: 0, max: 700, step: 50, labelStep: 100 }, {
      correctAnswer: [point(0.4, 150), point(2.8000000000000003, 400), point(1.1, 600), point(3, 250)],
    });
    const answer = [point(0.4, 150), point(2.8, 400), point(1.1, 600), point(3, 250)];

    expect(await score(question, answer)).toBe(1);
    expect(await score(question, [answer[0], point(2.7, 400), answer[2], answer[3]])).toBeLessThan(1);
  });

  it('19 * 0.05 stored as 0.9500000000000001, twice', async () => {
    const question = item({ min: 0, max: 1.5, step: 0.05 }, { min: 0, max: 2000, step: 100 }, {
      correctAnswer: [point(0.3, 800), point(0.9500000000000001, 1200), point(0.9500000000000001, 400), point(1.25, 1600)],
    });

    expect(await score(question, [point(0.3, 800), point(0.95, 1200), point(0.95, 400), point(1.25, 1600)])).toBe(1);
  });

  it('19 * 0.05 on the y axis', async () => {
    const question = item({ min: 0, max: 8, step: 1 }, { min: 0, max: 1.5, step: 0.05 }, {
      correctAnswer: [point(2, 0.3), point(4, 0.55), point(6, 0.9500000000000001), point(7, 1.2)],
    });

    expect(await score(question, [point(2, 0.3), point(4, 0.55), point(6, 0.95), point(7, 1.2)])).toBe(1);
  });

  it('noise on both coordinates of a 0.2 grid', async () => {
    const axis = { min: -4, max: 4, step: 0.2, labelStep: 1 };
    const question = item(axis, axis, {
      correctAnswer: [point(-1.4000000000000001, 3), point(1.2000000000000002, -3.4000000000000004)],
    });

    expect(await score(question, [point(-1.4, 3), point(1.2, -3.4)])).toBe(1);
    expect(await score(question, [point(-1.4, 3), point(1.2, -3.2)])).toBeLessThan(1);
  });

  it('a 0.1666667 step, where the graph ticks drift and match no key point', async () => {
    const question = item({ min: -0.5, max: 2.5, step: 0.1666667, labelStep: 1 }, { min: 0, max: 20, step: 2, labelStep: 4 }, {
      correctAnswer: [
        point(0.5000001000000001, 2),
        point(0.8333335, 6),
        point(1.1666669, 8),
        point(1.5000003, 12),
        point(2.0000004000000002, 18),
      ],
    });
    // the graph builds its ticks by adding the step and rounding to 4 decimals each time
    const ticks = [0.5001, 0.8335, 1.1669, 1.5003, 2.0004];
    const ys = [2, 6, 8, 12, 18];

    expect(await score(question, ticks.map((x, i) => point(x, ys[i])))).toBe(1);
    expect(await score(question, ticks.map((x, i) => point(x, ys[i] + 2)))).toBe(0);
  });

  it('a line with noise at both ends, drawn through other grid points', async () => {
    const axis = { min: -1, max: 6, step: 0.2 };
    const question = item(axis, axis, {
      correctAnswer: [{ type: 'line', from: p(0, 1.4000000000000001), to: p(1, 2.8000000000000003) }],
    });

    // lines were already compared by their equation, so this scored before PIE-1841 too
    expect(await score(question, [{ type: 'line', from: p(0, 1.4), to: p(2, 4.2) }])).toBe(1);
    expect(await score(question, [{ type: 'line', from: p(0, 1.4), to: p(2, 4.4) }])).toBe(0);
  });
});

describe('keys stored a fraction of a step off the grid', () => {
  it('points 1/60 off a unit grid', async () => {
    const axis = { min: 0, max: 10, step: 1, labelStep: 1 };
    const question = item(axis, axis, {
      correctAnswer: [point(3.9833333333333334, 5), point(6, 1.0166666666666666), point(8.016666666666667, 8), point(2, 9)],
    });

    expect(await score(question, [point(4, 5), point(6, 1), point(8, 8), point(2, 9)])).toBe(1);
  });

  it('an alternate without labels whose segment sits 0.038 off the grid', async () => {
    const axis = { min: -10, max: 10, step: 1, labelStep: 1 };
    const question = item(axis, axis, {
      alternate1: [{ type: 'segment', from: p(-6, 2.038), to: p(4, -7.962) }, point(-2, 6), point(3, 1)],
      correctAnswer: [
        { type: 'segment', from: p(-6, 2), to: p(4, -8) },
        point(-2, 6, { label: 'P' }),
        point(3, 1, { label: 'P' }),
      ],
    });
    const segment = { type: 'segment', from: p(-6, 2), to: p(4, -8) };

    expect(await score(question, [segment, point(-2, 6), point(3, 1)])).toBe(1);
    expect(await score(question, [segment, point(-2, 6, { label: 'P' }), point(3, 1, { label: 'P' })])).toBe(1);
  });

  it('a parabola keeps its stored shape, not the one through the nearest grid points', async () => {
    const axis = { min: -10, max: 10, step: 1, labelStep: 1 };
    const question = item(axis, axis, {
      correctAnswer: [{ type: 'parabola', root: p(2.005333333333333, -4.978666666666666), edge: p(3.530666666666667, 1.0346666666666666) }],
    });

    // no parabola through grid points matches a key like this one, which needs a content fix
    expect(await score(question, [{ type: 'parabola', root: p(2, -5), edge: p(4, 1) }])).toBe(0);
  });
});
