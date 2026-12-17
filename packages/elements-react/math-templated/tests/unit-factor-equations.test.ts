// Controllers also run server-side, so these run without a DOM.
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { outcome } from '../src/controller/index.js';

// Equations and inequalities with a factor after the unit, as in `A=24cm2` (PIE-1828). math-validation
// read the unit as one variable of two letters, which symbolic validation didn't count when comparing
// equations, so an answer with any other number scored as correct.
const OTHER_NUMBER: Array<[string, string]> = [
  ['A=24cm2', 'A=30cm2'],
  ['V=5ft3', 'V=7ft3'],
  ['x=60mi\\cdot2', 'x=50mi\\cdot2'],
  ['x>5cm\\cdot2', 'x>7cm\\cdot2'],
  ['x=5cm\\cdot2', 'x=5cm\\cdot2+1'],
  ['x=5cm\\cdot2', 'x=5cmx'],
];

const SAME: Array<[string, string]> = [
  ['A=24cm2', 'A=24cm\\cdot2'],
  ['x>5cm\\cdot2', 'x>5\\ cm\\cdot2'],
];

const EVALUATE = { mode: 'evaluate' } as const;
const question = (answer: string, validation: string) =>
  ({ responses: { '0': { answer, validation, alternates: {} } } }) as any;
const session = (value: string) => ({ id: '1', answers: { r0: { value } } }) as any;
const score = async (answer: string, value: string, validation: string) =>
  (await outcome(question(answer, validation), session(value), EVALUATE as any)).score;

describe.each(['literal', 'symbolic'])('a unit with a factor after it, %s validation', (validation) => {
  it.each(OTHER_NUMBER)('tells %s from %s, both ways', async (key, answer) => {
    expect(await score(key, answer, validation)).toBe(0);
    expect(await score(answer, key, validation)).toBe(0);
  });

  it.each(SAME)('still matches %s with %s, both ways', async (key, answer) => {
    expect(await score(key, answer, validation)).toBe(1);
    expect(await score(answer, key, validation)).toBe(1);
  });
});
