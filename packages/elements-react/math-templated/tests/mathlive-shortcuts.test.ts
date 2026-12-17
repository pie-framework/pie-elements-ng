// Controllers also run server-side, so these run without a DOM.
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { outcome } from '../src/controller/index.js';

// Typed shortcuts (PIE-1830). Each pair is [what MathQuill stored, what MathLive 0.111 stored for the
// same keys typed]. MathLive turns `pi`, `!=` and `+-` into `\pi`, `\ne` and `\pm` as they are typed;
// MathQuill kept the characters, and keys authored with it hold them, so the answer typed in MathLive
// scored as wrong.
const SHORTCUTS: Array<[string, string]> = [
  ['2pi', '2\\pi'],
  ['c=\\frac{pi}{b}', 'c=\\frac{\\pi}{b}'],
  ['x!=3', 'x\\ne3'],
  ['x=+-3', 'x=\\pm3'],
];

const EVALUATE = { mode: 'evaluate' } as const;
const question = (answer: string, validation: string | undefined) =>
  ({ responses: { '0': { answer, validation, alternates: {} } } }) as any;
const session = (value: string) => ({ id: '1', answers: { r0: { value } } }) as any;
const score = async (answer: string, value: string, validation: string | undefined) =>
  (await outcome(question(answer, validation), session(value), EVALUATE as any)).score;

// A response without a validation is compared as in symbolic mode.
describe.each([
  ['literal', 'literal'],
  ['symbolic', 'symbolic'],
  ['no', undefined],
])('pi, != and +- typed in MathLive, %s validation', (_label, validation) => {
  it.each(SHORTCUTS)('scores the key %s against what MathLive saved, %s', async (stored, typed) => {
    expect(await score(stored, typed, validation)).toBe(1);
  });

  it.each(SHORTCUTS)('scores a MathQuill answer %s against a key typed in MathLive, %s', async (stored, typed) => {
    expect(await score(typed, stored, validation)).toBe(1);
  });

  it('still scores wrong answers as wrong', async () => {
    expect(await score('2pi', '2', validation)).toBe(0);
    expect(await score('x!=3', 'x\\ne4', validation)).toBe(0);
    expect(await score('x=+-3', 'x=\\pm4', validation)).toBe(0);
    expect(await score('x=\\pm3', 'x=\\pm4', validation)).toBe(0);
    expect(await score('x=+-3', 'x=-3', validation)).toBe(0);
  });
});
