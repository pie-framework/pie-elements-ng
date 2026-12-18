import { describe, expect, it } from 'vitest';
import { model, outcome } from '../src/controller/index.js';
import { findSectionsInSolutionSet, findSelectedSection } from '../src/delivery/utils.js';

// What 14 * 0.1 and 28 * 0.1 come to in floating point: values no student can plot (DD-14447).
const Y14 = 1.4000000000000001;
const Y28 = 2.8000000000000003;

const grid = { min: -5, max: 5, step: 0.1 };
const line = (from: object, to: object) => ({ type: 'line', building: false, from, to, fill: 'Solid' });
const region = (points: object[]) => ({ type: 'polygon', building: false, closed: true, isSolution: true, points });
const p = (x: number, y: number) => ({ x, y });

/** The section of the clean lines a click at `click` selects, as the element stores it. */
const sectionAt = (lines: object[], click: { x: number; y: number }) =>
  region(findSelectedSection(findSectionsInSolutionSet({ numberOfLines: lines.length }, structuredClone(lines), grid, grid).sections, click));

const score = async (key: object[], answer: object[]) =>
  (
    await outcome(
      { domain: grid, range: grid, answers: { correctAnswer: { name: 'Correct Answer', marks: key } } } as any,
      { answer } as any,
      { mode: 'evaluate' } as any,
    )
  ).score;

describe('a correct answer whose coordinates carry floating-point noise', () => {
  it('scores a horizontal line whose key has one noisy end', async () => {
    const clean = [line(p(0, 1.4), p(1, 1.4))];
    const above = sectionAt(clean, p(0, 4));

    expect(await score([line(p(0, Y14), p(1, 1.4)), above], [...clean, above])).toBe(1);
  });

  it('scores a sloped line whose key has noise at both ends', async () => {
    const clean = [line(p(0, 1.4), p(1, 2.8))];
    const below = sectionAt(clean, p(0, -4));

    expect(await score([line(p(0, Y14), p(1, Y28)), below], [...clean, below])).toBe(1);
  });

  it('scores a key region whose stored vertex carries noise', async () => {
    const clean = [line(p(0, 1.4), p(1, 1.4))];
    const above = sectionAt(clean, p(0, 4));
    const noisy = { ...above, points: above.points.map((v: any) => (v.y === 1.4 ? { ...v, y: Y14 } : v)) };

    expect(await score([...clean, noisy], [...clean, above])).toBe(1);
  });

  it('marks every mark correct in evaluate mode', async () => {
    const clean = [line(p(0, 1.4), p(1, 1.4))];
    const above = sectionAt(clean, p(0, 4));
    const evaluated = await model(
      { domain: grid, range: grid, answers: { correctAnswer: { name: 'Correct Answer', marks: [line(p(0, Y14), p(1, 1.4)), above] } } } as any,
      { answer: [...clean, above] } as any,
      { mode: 'evaluate', role: 'student' } as any,
    );

    expect(evaluated.answersCorrected?.map((mark) => mark.correctness)).toEqual(['correct', 'correct']);
  });

  it('keeps a key line whose end is off the grid where it is stored', async () => {
    const key = line(p(0, 1.4), p(1, 1.43));
    // moving the key's end to the grid would make it this horizontal line
    const onGrid = line(p(0, 1.4), p(1, 1.4));
    const evaluated = await model(
      { domain: grid, range: grid, answers: { correctAnswer: { name: 'Correct Answer', marks: [key, sectionAt([key], p(0, 4))] } } } as any,
      { answer: [onGrid, sectionAt([onGrid], p(0, 4))] } as any,
      { mode: 'evaluate', role: 'student' } as any,
    );

    expect(evaluated.answersCorrected?.find((mark) => mark.type === 'line')?.correctness).toBe('incorrect');
  });

  it('still scores the other side of the line as wrong', async () => {
    const clean = [line(p(0, 1.4), p(1, 1.4))];

    expect(await score([line(p(0, Y14), p(1, 1.4)), sectionAt(clean, p(0, 4))], [...clean, sectionAt(clean, p(0, -4))])).toBe(
      0,
    );
  });
});

describe('a correct answer that matches as stored', () => {
  type Grid = { min: number; max: number; step: number };

  const scoreOn = async (on: Grid, key: object[], answer: object[]) =>
    (
      await outcome(
        { domain: on, range: on, answers: { correctAnswer: { name: 'Correct Answer', marks: key } } } as any,
        { answer } as any,
        { mode: 'evaluate' } as any,
      )
    ).score;
  const sectionOn = (on: Grid, lines: object[]) =>
    region(
      findSelectedSection(
        findSectionsInSolutionSet({ numberOfLines: lines.length }, structuredClone(lines), on, on).sections,
        p(on.min * 0.75, on.max * 0.75),
      ),
    );

  // Key lines whose ends have more than four decimals, on the line the student draws through grid points.
  const cases: [string, Grid, object, object][] = [
    [
      'a key stored to seven decimals on a 1/6 grid',
      { min: -2, max: 2, step: 0.1666667 },
      line(p(0, 0), p(0.3333334, 0.6666668)),
      line(p(0, 0), p(0.3334, 0.6668)),
    ],
    [
      'a key stored to seven decimals on a 1/3 grid',
      { min: -3, max: 3, step: 0.3333333 },
      line(p(0, 0), p(0.6666666, 1.3333332)),
      line(p(0, 0), p(1.3332, 2.6664)),
    ],
    [
      'a key whose ends sit 1/60 along the line',
      { min: -10, max: 10, step: 1 },
      line(p(1 / 60, 1 + 2 / 60), p(3 + 1 / 60, 7 + 2 / 60)),
      line(p(0, 1), p(1, 3)),
    ],
  ];

  it.each(cases)('scores the line of %s', async (_, on, key, answer) => {
    expect(await scoreOn(on, [key], [answer])).toBe(1);
  });

  it.each(cases)('scores the line and region of %s', async (_, on, key, answer) => {
    expect(await scoreOn(on, [key, sectionOn(on, [key])], [answer, sectionOn(on, [answer])])).toBe(1);
  });

  it('still scores a horizontal key line with one noisy end', async () => {
    expect(await score([line(p(0, Y14), p(1, 1.4))], [line(p(0, 1.4), p(1, 1.4))])).toBe(1);
  });

  it('still scores a key region taken from a key line stored just off the grid', async () => {
    const sixths = { min: -2, max: 2, step: 0.1666667 };
    // the key's end sits 0.00004 above the tick, so its region's far vertex is (-2, 0.334), the student's (-2, 0.333)
    const key = line(p(0, 0.33344), p(0.6668, 0.3334));
    const answer = line(p(0, 0.3334), p(0.6668, 0.3334));

    expect(await scoreOn(sixths, [key, sectionOn(sixths, [key])], [answer, sectionOn(sixths, [answer])])).toBe(1);
  });
});
