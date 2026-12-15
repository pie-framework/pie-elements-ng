// Controllers also run server-side, so these run without a DOM.
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { outcome } from '../src/controller/index.js';

// Brackets and braces typed in a response area (PIE-1827). Each pair is [what MathQuill stored, what
// MathLive 0.111 saves for the same typing]: MathLive writes `[`, `]`, `{` and `}` as `\lbrack`,
// `\rbrack`, `\lbrace` and `\rbrace`. An interval or a set matched its key only as the exact text, so
// a correct interval typed in MathLive scored as wrong.
const BRACKETS: Array<[string, string]> = [
  ['\\left[-3,2\\right)', '\\left\\lbrack-3,2\\right)'],
  ['\\left[1,4\\right]', '\\left\\lbrack1,4\\right\\rbrack'],
  ['\\left(1,4\\right]', '\\left(1,4\\right\\rbrack'],
  ['\\left\\{1,2\\right\\}', '\\left\\lbrace1,2\\right\\rbrace'],
  ['2\\left[x+1\\right]', '2\\left\\lbrack x+1\\right\\rbrack'],
];

const EVALUATE = { mode: 'evaluate' } as const;
const question = (answer: string, validation: string) =>
  ({ responses: { '0': { answer, validation, alternates: {} } } }) as any;
const session = (value: string) => ({ id: '1', answers: { r0: { value } } }) as any;
const score = async (answer: string, value: string, validation: string) =>
  (await outcome(question(answer, validation), session(value), EVALUATE as any)).score;

describe.each(['literal', 'symbolic'])('brackets typed in MathLive, %s validation', (validation) => {
  it.each(BRACKETS)('scores %s against what MathLive saved, %s', async (stored, typed) => {
    expect(await score(stored, typed, validation)).toBe(1);
  });

  it.each(BRACKETS)('scores %s against a key typed in MathLive', async (stored, typed) => {
    expect(await score(typed, stored, validation)).toBe(1);
  });

  it('still tells other intervals and sets apart', async () => {
    expect(await score('\\left[-3,2\\right)', '\\left(-3,2\\right)', validation)).toBe(0);
    expect(await score('\\left[-3,2\\right)', '\\left\\lbrack-3,2\\right\\rbrack', validation)).toBe(0);
    expect(await score('\\left\\{1,2\\right\\}', '\\left\\lbrace1,3\\right\\rbrace', validation)).toBe(0);
  });
});
