import { describe, expect, it } from 'vitest';
import { fromMathLive } from '@pie-lib/math-input-mathlive';
import { outcome } from '../src/controller/index.js';

/**
 * An answer typed in the MathLive editor must score as the same answer did when
 * MathQuill stored it (PIE-1514).
 *
 * Each pair is [what MathQuill stored, what MathLive 0.110 serialises for the
 * same content once it is typed or edited]. The second column was recorded in
 * Chrome through the editor's own path (`toMathLive` -> `<math-field>.value` ->
 * `getValue`): MathLive drops the braces around single-digit arguments, which the
 * scorer does not parse. A real `<math-field>` does not run under happy-dom, so
 * the serialisations are recorded rather than produced here; re-record them when
 * MathLive is upgraded.
 *
 * The keys include production answers (`\frac{3}{7}`, `9\frac{3}{4}`) whose items
 * accept a fraction only.
 */
const TYPED: Array<[string, string]> = [
  ['\\frac{1}{2}', '\\frac12'],
  ['2\\frac{1}{2}', '2\\frac12'],
  ['\\frac{3}{7}', '\\frac37'],
  ['9\\frac{3}{4}', '9\\frac34'],
  ['\\frac{1}{2}x', '\\frac12x'],
  ['x^{\\frac{1}{2}}', 'x^{\\frac12}'],
  ['\\sqrt{2}', '\\sqrt2'],
  ['\\frac{a}{\\sqrt{2}}', '\\frac{a}{\\sqrt2}'],
  ['\\frac{\\sqrt{3}}{2}', '\\frac{\\sqrt3}{2}'],
  ['\\sqrt{\\frac{1}{4}}', '\\sqrt{\\frac14}'],
];

const EVALUATE = { mode: 'evaluate' } as const;

const simple = (answer: string, validation: string) =>
  ({ responseType: 'Simple', responses: [{ id: '1', answer, validation, alternates: {} }] }) as any;

const score = async (question: any, session: Record<string, string>) =>
  (await outcome(question, { id: '1', ...session } as any, EVALUATE as any)).score;

describe('answers typed in MathLive score as their MathQuill form', () => {
  describe.each(['literal', 'symbolic'])('%s validation', (validation) => {
    it.each(TYPED)('a student typing %s', async (stored, typed) => {
      expect(await score(simple(stored, validation), { response: fromMathLive(typed) })).toBe(1);
    });

    it.each(TYPED)('an author typing %s as the key', async (stored, typed) => {
      expect(await score(simple(fromMathLive(typed), validation), { response: stored })).toBe(1);
    });
  });

  it('accepts a decimal for a fraction typed with the fraction key (symbolic)', async () => {
    expect(await score(simple('0.5', 'symbolic'), { response: fromMathLive('\\frac12') })).toBe(1);
    expect(await score(simple(fromMathLive('\\frac12'), 'symbolic'), { response: '0.5' })).toBe(1);
  });
});

/**
 * The comparison keys (PIE-1789). Each pair is [what MathQuill stored, what MathLive 0.111 stored for
 * the same key]. MathQuill turned the keypad's `\lt`, `\gt` and `\neq` into `<`, `>` and `\ne`;
 * MathLive kept the command (recorded in Chrome: `insert('\\lt')`, then `getValue('latex')`), while
 * typing `<` stored `<`. An answer of just the sign is not an expression the scorer parses, so only
 * the exact text matched and the keypad answer scored as wrong.
 */
const KEYPAD: Array<[string, string]> = [
  ['<', '\\lt'],
  ['>', '\\gt'],
  ['\\ne', '\\neq'],
];

const advanced = (answer: string, validation: string) =>
  ({
    responseType: 'Advanced Multi',
    expression: '{{response}}',
    responses: [{ id: '1', answer, validation, alternates: {} }],
  }) as any;

describe('a comparison sign entered with the keypad (PIE-1789)', () => {
  describe.each(['literal', 'symbolic'])('%s validation', (validation) => {
    it.each(KEYPAD)('a student pressing the %s key', async (stored, keypad) => {
      expect(await score(simple(stored, validation), { response: fromMathLive(keypad) })).toBe(1);
      expect(await score(advanced(stored, validation), { completeAnswer: fromMathLive(keypad) })).toBe(1);
    });

    // Sessions saved before the fix hold the command, and keep it when they are scored again.
    it.each(KEYPAD)('a %s answer saved by the keypad before the fix', async (stored, keypad) => {
      expect(await score(simple(stored, validation), { response: keypad })).toBe(1);
      expect(await score(advanced(stored, validation), { completeAnswer: keypad })).toBe(1);
    });

    // Items authored with the MathLive keypad before the fix hold the command as the key.
    it.each(KEYPAD)('a key the author entered with the %s key', async (stored, keypad) => {
      expect(await score(simple(keypad, validation), { response: stored })).toBe(1);
    });

    it('still tells the signs apart', async () => {
      expect(await score(simple('<', validation), { response: '\\gt' })).toBe(0);
      expect(await score(simple('<', validation), { response: '>' })).toBe(0);
      expect(await score(simple('\\lt', validation), { response: '\\le' })).toBe(0);
      expect(await score(simple('\\ne', validation), { response: '=' })).toBe(0);
    });
  });
});

/**
 * Typed shortcuts (PIE-1830). Each pair is [what MathQuill stored, what MathLive 0.111 stored for the
 * same keys typed]. MathLive turns `pi`, `!=` and `+-` into `\pi`, `\ne` and `\pm` as they are typed
 * (recorded in Chrome, math-inline-typed-shortcuts.spec.ts). MathQuill kept the characters, and keys
 * authored with it hold them, so the answer typed in MathLive scored as wrong.
 */
const SHORTCUTS: Array<[string, string]> = [
  ['2pi', '2\\pi'],
  ['c=\\frac{pi}{b}', 'c=\\frac{\\pi}{b}'],
  ['pir^{2}', '\\pi r^{2}'],
  ['x!=3', 'x\\ne3'],
  ['x=+-3', 'x=\\pm3'],
];

describe('pi, != and +- typed in MathLive score as their MathQuill form (PIE-1830)', () => {
  describe.each(['literal', 'symbolic'])('%s validation', (validation) => {
    it.each(SHORTCUTS)('a key typed as %s in MathQuill, a student typing %s', async (stored, typed) => {
      expect(await score(simple(stored, validation), { response: fromMathLive(typed) })).toBe(1);
      expect(await score(advanced(stored, validation), { completeAnswer: fromMathLive(typed) })).toBe(1);
    });

    it.each(SHORTCUTS)('a MathQuill answer %s, a key typed as %s in MathLive', async (stored, typed) => {
      expect(await score(simple(fromMathLive(typed), validation), { response: stored })).toBe(1);
      expect(await score(advanced(fromMathLive(typed), validation), { completeAnswer: stored })).toBe(1);
    });

    it('still scores wrong answers as wrong', async () => {
      expect(await score(simple('2pi', validation), { response: '2' })).toBe(0);
      expect(await score(simple('x!=3', validation), { response: 'x\\ne4' })).toBe(0);
      expect(await score(simple('x!=3', validation), { response: 'x=3' })).toBe(0);
      expect(await score(simple('x=+-3', validation), { response: 'x=\\pm4' })).toBe(0);
      expect(await score(simple('x=\\pm3', validation), { response: 'x=\\pm4' })).toBe(0);
    });

    // The key stands for both values, so one of them is not the answer.
    it('scores one of the two values as wrong against a ± key', async () => {
      expect(await score(simple('x=+-3', validation), { response: 'x=-3' })).toBe(0);
      expect(await score(simple('x=\\pm3', validation), { response: 'x=-3' })).toBe(0);
    });
  });
});
