import { describe, expect, it } from 'vitest';
import { fromMathLive } from '@pie-lib/math-input-mathlive';
import { getLogTrace, model, outcome } from '../src/controller/index.js';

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

/**
 * Brackets and braces (PIE-1827). Each pair is [what MathQuill stored, what MathLive 0.111 saves for
 * the same typing], recorded in Chrome by typing into a math-inline response box. MathLive writes
 * `[`, `]`, `{` and `}` as `\lbrack`, `\rbrack`, `\lbrace` and `\rbrace`, which the scorer read as
 * something else. An interval or a set matched its key only as the exact text, so a correct
 * interval typed in MathLive scored as wrong.
 */
const BRACKETS: Array<[string, string]> = [
  ['\\left[-3,2\\right)', '\\left\\lbrack-3,2\\right)'],
  ['\\left[1,4\\right]', '\\left\\lbrack1,4\\right\\rbrack'],
  ['\\left(1,4\\right]', '\\left(1,4\\right\\rbrack'],
  ['\\left\\{1,2\\right\\}', '\\left\\lbrace1,2\\right\\rbrace'],
  ['2\\left[x+1\\right]', '2\\left\\lbrack x+1\\right\\rbrack'],
];

describe('brackets typed in MathLive (PIE-1827)', () => {
  describe.each(['literal', 'symbolic'])('%s validation', (validation) => {
    it.each(BRACKETS)('a student typing %s', async (stored, typed) => {
      expect(await score(simple(stored, validation), { response: fromMathLive(typed) })).toBe(1);
      expect(await score(advanced(stored, validation), { completeAnswer: fromMathLive(typed) })).toBe(1);
    });

    // Sessions saved before the fix hold the commands, and score right when they are scored again.
    it.each(BRACKETS)('a %s answer saved before the fix', async (stored, typed) => {
      expect(await score(simple(stored, validation), { response: typed })).toBe(1);
    });

    it.each(BRACKETS)('a key the author typed as %s', async (stored, typed) => {
      expect(await score(simple(fromMathLive(typed), validation), { response: stored })).toBe(1);
    });

    // Production item be008cf6-b7c7-401a-aed2-d90c6a22c7bf.
    it('an interval up to infinity', async () => {
      const question = simple('\\left[-5,\\infty\\right)', validation);
      expect(await score(question, { response: '\\left\\lbrack-5,\\infty\\right)' })).toBe(1);
      expect(await score(question, { response: '\\left(-5,\\infty\\right)' })).toBe(0);
    });

    it('still tells other intervals and sets apart', async () => {
      const interval = simple('\\left[-3,2\\right)', validation);
      expect(await score(interval, { response: '\\left(-3,2\\right)' })).toBe(0);
      expect(await score(interval, { response: '\\left\\lbrack-3,2\\right\\rbrack' })).toBe(0);
      expect(await score(interval, { response: '\\left\\lbrack-2,3\\right)' })).toBe(0);
      expect(await score(simple('\\left[1,4\\right]', validation), { response: '\\left\\lbrack1,5\\right\\rbrack' })).toBe(0);
      expect(await score(simple('\\left\\{1,2\\right\\}', validation), { response: '\\left\\lbrace1,3\\right\\rbrace' })).toBe(0);
      expect(await score(simple('2\\left[x+1\\right]', validation), { response: '2\\left\\lbrack x+2\\right\\rbrack' })).toBe(0);
    });

    // The parser read `[a,b]`, `(a,b)` and `a,b` as one list (PIE-1831), and the commands
    // written as brackets let a MathLive answer reach it.
    it('does not take a closed interval for an open one', async () => {
      for (const key of ['\\left(-3,2\\right)', '(-3,2)']) {
        for (const typed of ['\\left\\lbrack-3,2\\right\\rbrack', '\\lbrack-3,2\\rbrack']) {
          expect(await score(simple(key, validation), { response: fromMathLive(typed) })).toBe(0);
          expect(await score(advanced(key, validation), { completeAnswer: fromMathLive(typed) })).toBe(0);
        }
      }
    });

    it('does not take an open interval for a closed one', async () => {
      const key = '\\left\\lbrack-3,2\\right\\rbrack';
      expect(await score(simple(key, validation), { response: '\\left(-3,2\\right)' })).toBe(0);
      expect(await score(advanced(key, validation), { completeAnswer: '(-3,2)' })).toBe(0);
      expect(await score(simple('\\left[1,4\\right]', validation), { response: '\\left(1,4\\right)' })).toBe(0);
    });

    it('does not take a closed interval with its ends swapped', async () => {
      const ignoreOrder = { ...simple('\\left[-3,2\\right]', validation) };
      ignoreOrder.responses = [{ ...ignoreOrder.responses[0], ignoreOrder: true }];
      for (const question of [simple('\\left[-3,2\\right]', validation), ignoreOrder]) {
        expect(await score(question, { response: fromMathLive('\\left\\lbrack2,-3\\right\\rbrack') })).toBe(0);
        expect(await score(question, { response: fromMathLive('\\left\\lbrack-3,2\\right\\rbrack') })).toBe(1);
      }
    });

    it('does not take a list in brackets for a list without them', async () => {
      const typed = fromMathLive('\\left\\lbrack1,4\\right\\rbrack');
      expect(await score(simple('1,4', validation), { response: typed })).toBe(0);
      expect(await score(simple('\\left(1,4\\right)', validation), { response: typed })).toBe(0);
      expect(await score(simple('\\left[1,4\\right]', validation), { response: typed })).toBe(1);
    });

    it('takes a set whose minus sign was pasted as U+2212', async () => {
      const question = simple('\\left\\lbrace-1,1\\right\\rbrace', validation);
      expect(await score(question, { response: '\\left\\lbrace\u22121,1\\right\\rbrace' })).toBe(1);
      expect(await score(question, { response: '\\left\\lbrace1,1\\right\\rbrace' })).toBe(0);
    });
  });
});

/**
 * An Advanced Multi expression with a space around its response box (PIE-1826). The MathLive editor
 * saves `completeAnswer` as the stored expression with each box replaced by its answer, spaces
 * included, so ` {{response}}` saves ` =-6.07` where the key is `=-6.07`. An answer that parses as math
 * scored right anyway; one compared as text (`=…`, `[…`, ratios, `;` lists) scored 0. The answers are
 * from production items 5476458, 5624082 and 4278548.
 */
const TEXT_COMPARED = ['=-6.07', 'x=11;y=-3', '[1,4)', '1:6'];

const saved = (expression: string, answer: string) => expression.replace('{{response}}', answer);

const advancedIn = (expression: string, answer: string, validation: string) => ({
  ...advanced(answer, validation),
  expression,
});

describe('an Advanced Multi answer saved with the spaces around its box (PIE-1826)', () => {
  describe.each(['literal', 'symbolic'])('%s validation', (validation) => {
    describe.each([' {{response}}', '{{response}} ', '  {{response}}  '])('expression %j', (expression) => {
      it.each(TEXT_COMPARED)('scores %s as correct', async (answer) => {
        const question = advancedIn(expression, answer, validation);

        expect(await score(question, { completeAnswer: saved(expression, answer) })).toBe(1);
      });

      it.each(TEXT_COMPARED)('still scores a wrong answer for %s as wrong', async (answer) => {
        const question = advancedIn(expression, answer, validation);

        expect(await score(question, { completeAnswer: saved(expression, `${answer}1`) })).toBe(0);
      });
    });

    // A key with a stray space at its ends matches the answer without it.
    it.each(TEXT_COMPARED)('scores %s against a key saved with a space', async (answer) => {
      expect(await score(advanced(` ${answer} `, validation), { completeAnswer: answer })).toBe(1);
    });
  });

  it('keeps an answer that ends in a TeX control space as it is', async () => {
    // `x\ ` is `x` and a space; cutting the space would leave a dangling `\`.
    expect(await score(advanced('x\\ ', 'literal'), { completeAnswer: ' x\\ ' })).toBe(1);
  });

  // The session holds whatever was sent as the answer, so its length has no bound.
  it('scores a long run of backslashes without slowing down', async () => {
    const answer = `${'\\'.repeat(20_000)}x `;
    const start = performance.now();

    expect(await score(advanced('x', 'literal'), { completeAnswer: answer })).toBe(0);
    expect(await score(simple('x', 'literal'), { response: answer })).toBe(0);

    expect(performance.now() - start).toBeLessThan(1_000);
  }, 60_000);

  it('marks an empty box as unanswered, as when the expression has no space', async () => {
    const question = advancedIn(' {{response}}', '=-6.07', 'literal');
    const session = { id: '1', completeAnswer: saved(' {{response}}', '') };

    const out = await model(question, session as any, EVALUATE as any);

    expect(out.correctness).toMatchObject({ correctness: 'unanswered', score: '0%' });
    expect(getLogTrace(question, session as any, EVALUATE as any)).toEqual([
      'Student entered a response, but then it was removed.',
    ]);
  });
});
