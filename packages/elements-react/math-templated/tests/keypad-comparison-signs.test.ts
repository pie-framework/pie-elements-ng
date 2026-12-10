// Controllers also run server-side, so these run without a DOM.
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { outcome } from '../src/controller/index.js';

// A response area holding just a comparison sign, as in "3 [ ] 5" (PIE-1789). Each pair is [what
// MathQuill stored, what the MathLive keypad stored for the same key]. The sign alone is not an
// expression the scorer parses, so only the exact text matched and the keypad answer scored as wrong.
const KEYPAD: Array<[string, string]> = [
  ['<', '\\lt'],
  ['>', '\\gt'],
  ['\\ne', '\\neq'],
];

const EVALUATE = { mode: 'evaluate' } as const;
const question = (answer: string, validation: string) =>
  ({ responses: { '0': { answer, validation, alternates: {} } } }) as any;
const session = (value: string) => ({ id: '1', answers: { r0: { value } } }) as any;
const score = async (answer: string, value: string, validation: string) =>
  (await outcome(question(answer, validation), session(value), EVALUATE as any)).score;

describe.each(['literal', 'symbolic'])('a comparison sign entered with the keypad, %s validation', (validation) => {
  it.each(KEYPAD)('scores the %s key against what the keypad saved, %s', async (stored, keypad) => {
    expect(await score(stored, keypad, validation)).toBe(1);
  });

  it.each(KEYPAD)('scores a %s typed against a key entered with the keypad', async (stored, keypad) => {
    expect(await score(keypad, stored, validation)).toBe(1);
  });

  it('still tells the signs apart', async () => {
    expect(await score('<', '\\gt', validation)).toBe(0);
    expect(await score('<', '>', validation)).toBe(0);
  });
});
