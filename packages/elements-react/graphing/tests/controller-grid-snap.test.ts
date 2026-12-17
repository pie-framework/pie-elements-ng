// Controllers also run server-side, so these run without a DOM.
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { model, outcome } from '../src/controller/index.js';

// Made-up axes: x steps by 0.1, y by 10.
const domain = { min: -0.2, max: 3, step: 0.1, labelStep: 0.5 };
const range = { min: 0, max: 500, step: 10, labelStep: 50 };

// What 17 * 0.1, 14 * 0.1 and 28 * 0.1 come to in floating point: values no student can plot.
const X17 = 1.7000000000000002;
const Y14 = 1.4000000000000001;
const Y28 = 2.8000000000000003;

const question = (marks: object[], axes: object = { domain, range }) =>
  ({
    scoringType: 'dichotomous',
    ...axes,
    answers: { correctAnswer: { name: 'Correct Answer', marks } },
  }) as any;

const score = async (key: object[], answer: object[], axes?: object) =>
  (await outcome(question(key, axes), { id: '1', answer } as any, { mode: 'evaluate' } as any)).score;

const p = (x: number, y: number) => ({ x, y });
const point = (x: number, y: number, extra: object = {}) => ({ type: 'point', x, y, ...extra });

describe('a correct answer whose coordinates carry floating-point noise', () => {
  it('scores the point the student plotted on the grid (DD-14447)', async () => {
    expect(await score([point(X17, 260)], [point(1.7, 260)])).toBe(1);
  });

  it('marks that point correct in evaluate mode, with no missing point drawn over it', async () => {
    const evaluated = await model(question([point(X17, 260)]), { answer: [point(1.7, 260)] } as any, {
      mode: 'evaluate',
      role: 'student',
    } as any);

    expect(evaluated.answersCorrected?.map((mark) => mark.correctness)).toEqual(['correct']);
  });

  it('keeps the coordinates the student stored', async () => {
    const evaluated = await model(question([point(X17, 260)]), { answer: [point(1.7, 260)] } as any, {
      mode: 'evaluate',
      role: 'student',
    } as any);

    expect(evaluated.answersCorrected?.[0]).toMatchObject({ x: 1.7, y: 260 });
  });

  // The y axis steps by 0.1 here, so 14 * 0.1 and 28 * 0.1 are noise on grid values.
  const fine = { domain: { min: -1, max: 5, step: 0.1 }, range: { min: -1, max: 5, step: 0.1 } };

  it.each([
    ['sloped line', { type: 'line', from: p(0, Y14), to: p(1, Y28) }, { type: 'line', from: p(0, 1.4), to: p(1, 2.8) }],
    ['horizontal line', { type: 'line', from: p(0, Y14), to: p(1, 1.4) }, { type: 'line', from: p(0, 1.4), to: p(1, 1.4) }],
    ['segment', { type: 'segment', from: p(0, Y14), to: p(1, Y28) }, { type: 'segment', from: p(0, 1.4), to: p(1, 2.8) }],
    ['vector', { type: 'vector', from: p(0, Y14), to: p(1, Y28) }, { type: 'vector', from: p(0, 1.4), to: p(1, 2.8) }],
    ['ray', { type: 'ray', from: p(0, Y14), to: p(1, Y28) }, { type: 'ray', from: p(0, 1.4), to: p(1, 2.8) }],
    [
      'polygon',
      { type: 'polygon', closed: true, points: [p(0, Y14), p(1, Y28), p(X17, 0)] },
      { type: 'polygon', closed: true, points: [p(0, 1.4), p(1, 2.8), p(1.7, 0)] },
    ],
    ['circle', { type: 'circle', root: p(0, Y14), edge: p(1, Y28) }, { type: 'circle', root: p(0, 1.4), edge: p(1, 2.8) }],
    ['parabola', { type: 'parabola', root: p(0, Y14), edge: p(1, Y28) }, { type: 'parabola', root: p(0, 1.4), edge: p(1, 2.8) }],
    ['sine', { type: 'sine', root: p(0, Y14), edge: p(1, Y28) }, { type: 'sine', root: p(0, 1.4), edge: p(1, 2.8) }],
    ['absolute', { type: 'absolute', root: p(0, Y14), edge: p(1, Y28) }, { type: 'absolute', root: p(0, 1.4), edge: p(1, 2.8) }],
    [
      'exponential',
      { type: 'exponential', root: p(0, Y14), edge: p(1, Y28) },
      { type: 'exponential', root: p(0, 1.4), edge: p(1, 2.8) },
    ],
  ])('scores a %s drawn through the same grid points', async (_name, key, answer) => {
    expect(await score([key], [answer], fine)).toBe(1);
  });

  it('scores the key the same when the noise is in the student answer', async () => {
    expect(await score([point(1.7, 260)], [point(X17, 260)])).toBe(1);
  });
});

describe('snapping to the grid', () => {
  it('still scores a neighbouring grid point as wrong', async () => {
    expect(await score([point(X17, 260)], [point(1.6, 260)])).toBe(0);
    expect(await score([point(X17, 260)], [point(1.8, 260)])).toBe(0);
    expect(await score([point(X17, 260)], [point(1.7, 250)])).toBe(0);
  });

  it('snaps x to the domain step and y to the range step', async () => {
    // 1.74 is nearer 1.7 on a 0.1 grid; 264 is nearer 260 on a 10 grid
    expect(await score([point(1.74, 264)], [point(1.7, 260)])).toBe(1);
    expect(await score([point(1.76, 264)], [point(1.7, 260)])).toBe(0);
  });

  it('scores a key point a little off the grid at the grid point a student can plot', async () => {
    expect(await score([point(1.69, 260)], [point(1.7, 260)])).toBe(1);
  });

  it('uses the default unit grid when the model has no axes', async () => {
    expect(await score([point(3.0000000000000004, 2)], [point(3, 2)], {})).toBe(1);
  });

  it('falls back to four decimals for an axis without a usable step', async () => {
    const noStep = { domain: { min: 0, max: 5 }, range: { min: 0, max: 500, step: 0 } };

    expect(await score([point(X17, 260)], [point(1.7, 260)], noStep)).toBe(1);
    expect(await score([point(1.7001, 260)], [point(1.7, 260)], noStep)).toBe(0);
  });

  it('still requires a labelled point to carry its label', async () => {
    const labelled = [point(X17, 260, { label: 'A' })];

    expect(await score(labelled, [point(1.7, 260, { label: 'A' })])).toBe(1);
    expect(await score(labelled, [point(1.7, 260, { label: 'B' })])).toBe(0);
  });

  it('counts two answers on the same grid point once', async () => {
    expect(await score([point(1.7, 260)], [point(1.7, 260), point(X17, 260)])).toBe(1);
  });
});

const unit = { domain: { min: -10, max: 10, step: 1 }, range: { min: -10, max: 10, step: 1 } };

describe('a key point a fraction of a step off the grid', () => {
  // these marks are the points themselves, so the key is the grid points nearest the stored ones
  it.each([
    ['point', point(2.04, 2.96), point(2, 3)],
    ['segment', { type: 'segment', from: p(0, 0.04), to: p(3, 2.04) }, { type: 'segment', from: p(0, 0), to: p(3, 2) }],
    ['vector', { type: 'vector', from: p(0, 0.04), to: p(3, 2.04) }, { type: 'vector', from: p(0, 0), to: p(3, 2) }],
    [
      'polygon',
      { type: 'polygon', closed: true, points: [p(0, 0.04), p(3, 2.04), p(4, -0.04)] },
      { type: 'polygon', closed: true, points: [p(0, 0), p(3, 2), p(4, 0)] },
    ],
  ])('puts a %s on the nearest grid points', async (_name, key, answer) => {
    expect(await score([key], [answer], unit)).toBe(1);
  });

  // these are compared by their shape, which moving a key point would change
  it.each([
    ['line', { type: 'line', from: p(0, 0), to: p(2, 1.4) }, { type: 'line', from: p(0, 0), to: p(2, 1) }],
    ['ray', { type: 'ray', from: p(0, 0), to: p(2, 1.4) }, { type: 'ray', from: p(0, 0), to: p(2, 1) }],
    ['circle', { type: 'circle', root: p(0, 0), edge: p(3.4, 0) }, { type: 'circle', root: p(0, 0), edge: p(3, 0) }],
    ['parabola', { type: 'parabola', root: p(0, 0), edge: p(2, 1.4) }, { type: 'parabola', root: p(0, 0), edge: p(2, 1) }],
    ['sine', { type: 'sine', root: p(0, 0), edge: p(2, 1.4) }, { type: 'sine', root: p(0, 0), edge: p(2, 1) }],
    ['absolute', { type: 'absolute', root: p(0, 0), edge: p(2, 1.4) }, { type: 'absolute', root: p(0, 0), edge: p(2, 1) }],
    [
      'exponential',
      { type: 'exponential', root: p(0, 1), edge: p(2, 4.4) },
      { type: 'exponential', root: p(0, 1), edge: p(2, 4) },
    ],
  ])('keeps the shape of a %s rather than moving its points to the grid', async (_name, key, answer) => {
    expect(await score([key], [answer], unit)).toBe(0);
  });
});

describe('an exponential whose value at x = 0 is tiny', () => {
  // y = 10^(x - 5): a is 0.00001
  const key = { type: 'exponential', root: p(5, 1), edge: p(6, 10) };

  it('scores the same curve', async () => {
    expect(await score([key], [{ ...key }], unit)).toBe(1);
  });

  it.each([
    ['shifted one step right', { type: 'exponential', root: p(6, 1), edge: p(7, 10) }],
    ['mirrored below the x axis', { type: 'exponential', root: p(5, -1), edge: p(6, -10) }],
  ])('still scores the curve %s as wrong', async (_name, answer) => {
    expect(await score([key], [answer], unit)).toBe(0);
  });

  it('still scores a shifted decay curve as wrong', async () => {
    const decay = { type: 'exponential', root: p(-5, 1), edge: p(-6, 10) };

    expect(await score([decay], [{ type: 'exponential', root: p(-6, 1), edge: p(-7, 10) }], unit)).toBe(0);
  });
});

describe('a grid whose step has seven decimals', () => {
  // keys stored as index * step to seven decimals; answers on the graph's ticks, which add the step
  // and round to four decimals each time, so they drift away from the key
  const sixth = { domain: { min: -1, max: 1, step: 0.1666667 }, range: { min: -1, max: 1, step: 0.1666667 } };
  const third = { domain: { min: -2, max: 2, step: 0.3333333 }, range: { min: -2, max: 2, step: 0.3333333 } };

  it.each([
    [
      'line on a 1/6 grid',
      sixth,
      { type: 'line', from: p(0.3333334, 0.1666667), to: p(1.0000002, 0.5000001) },
      { type: 'line', from: p(0.3334, 0.1667), to: p(1.0002, 0.5001) },
    ],
    [
      'line on a 1/6 grid, through the origin',
      sixth,
      { type: 'line', from: p(-1.0000002, -0.6666668), to: p(0, 0) },
      { type: 'line', from: p(-1.0002, -0.6668), to: p(0, 0) },
    ],
    [
      'ray on a 1/3 grid',
      third,
      { type: 'ray', from: p(0, 0), to: p(-1.6666665, -1.9999998) },
      { type: 'ray', from: p(0, 0), to: p(-1.6665, -1.9998) },
    ],
    [
      'absolute on a 1/3 grid',
      third,
      { type: 'absolute', root: p(0, 0), edge: p(-0.6666666, -1.9999998) },
      { type: 'absolute', root: p(0, 0), edge: p(-0.6666, -1.9998) },
    ],
  ])('still scores a %s drawn on the ticks', async (_name, axes, key, answer) => {
    expect(await score([key], [answer], axes)).toBe(1);
  });
});
