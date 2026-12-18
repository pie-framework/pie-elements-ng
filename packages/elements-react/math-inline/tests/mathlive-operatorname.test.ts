import { describe, expect, it } from 'vitest';
import { outcome } from '../src/controller/index.js';
import { operatorNamesAsLetters } from '../src/controller/utils.js';

/**
 * Letters the MathLive editor saves as an operator name (PIE-1828). Each pair is [what MathQuill
 * stored, what MathLive 0.111 saved for the same keys typed], recorded in Chrome through
 * math-inline's delivery: units after a number, and `ch` and `th` inside words, become
 * `\operatorname{\mathrm{…}}`, or `\operatorname{…}` for `ch` typed alone. Keys from MathQuill hold
 * the letters, so the saved answer scored 0 under literal and symbolic validation. The last pair is a
 * production alternate.
 */
const TYPED: Array<[string, string]> = [
  ['5cm', '5\\operatorname{\\mathrm{cm}}'],
  ['3.82mm', '3.82\\operatorname{\\mathrm{mm}}'],
  ['5km', '5\\operatorname{\\mathrm{km}}'],
  ['2kg', '2\\operatorname{\\mathrm{kg}}'],
  ['3ft', '3\\operatorname{\\mathrm{ft}}'],
  ['4mi', '4\\operatorname{\\mathrm{mi}}'],
  ['6lb', '6\\operatorname{\\mathrm{lb}}'],
  ['5cm^2', '5\\operatorname{\\mathrm{cm}}^2'],
  ['the', '\\operatorname{\\mathrm{th}}e'],
  ['math', 'ma\\operatorname{\\mathrm{th}}'],
  ['ch', '\\operatorname{ch}'],
  ['21\\ key\\ chains', '21\\ key\\ \\operatorname{\\mathrm{ch}}ains'],
];

/** [key, answer] pairs that differ: miles against minutes, and a unit with a factor after it. */
const MILES_NOT_MINUTES: Array<[string, string]> = [
  ['5min', '5\\operatorname{\\mathrm{mi}}'],
  ['5\\ min', '5\\operatorname{\\mathrm{mi}}'],
  ['30min', '30\\operatorname{\\mathrm{mi}}'],
  ['5\\operatorname{\\mathrm{min}}', '5\\operatorname{\\mathrm{mi}}'],
  ['5min', '5mi'],
  ['5min', '5\\operatorname{\\mathrm{min}}^2'],
  ['5\\operatorname{\\mathrm{mi}}', '5\\operatorname{\\mathrm{mi}}^2'],
  ['5\\operatorname{\\mathrm{mi}}', '5miles'],
  ['5\\operatorname{\\mathrm{cm}}', '5cm\\cdot2'],
];

/**
 * [key, answer] equations and inequalities with a factor after the unit and another number. The unit
 * was read as one variable of two letters, which symbolic validation didn't count when comparing
 * equations, so an answer with any number matched.
 */
const UNIT_AND_FACTOR_OTHER_NUMBER: Array<[string, string]> = [
  ['A=24cm2', 'A=30cm2'],
  ['A=24cm2', 'A=30\\operatorname{\\mathrm{cm}}2'],
  ['V=5ft3', 'V=7\\operatorname{\\mathrm{ft}}3'],
  ['x=60mi\\cdot2', 'x=50\\operatorname{\\mathrm{mi}}\\cdot2'],
  ['x>5cm\\cdot2', 'x>7\\operatorname{\\mathrm{cm}}\\cdot2'],
  ['x=5cm\\cdot2', 'x=5cm\\cdot2+1'],
  ['x=5cm\\cdot2', 'x=5\\operatorname{\\mathrm{cm}}x'],
];

/** [key, answer] pairs of the same equation or inequality with a factor after the unit. */
const UNIT_AND_FACTOR_SAME: Array<[string, string]> = [
  ['A=24cm2', 'A=24\\operatorname{\\mathrm{cm}}2'],
  ['x>5cm\\cdot2', 'x>5\\operatorname{\\mathrm{cm}}\\cdot2'],
];

/** [key, answer] pairs that are the same minutes in other spellings. */
const SAME_MINUTES: Array<[string, string]> = [
  ['5min', '5\\operatorname{\\mathrm{min}}'],
  ['5\\ min', '5\\operatorname{\\mathrm{min}}'],
  ['5min^2', '5\\operatorname{\\mathrm{min}}^2'],
  ['5mi', '5\\ \\operatorname{\\mathrm{mi}}'],
];

const EVALUATE = { mode: 'evaluate' } as const;

const question = (responseType: string, answer: string, validation: string) =>
  ({
    responseType,
    expression: '{{response}}',
    responses: [{ id: '1', answer, validation, alternates: {} }],
  }) as any;

/** The score of `answer` against the key `key`, entered as a Simple or an Advanced Multi response. */
const score = async (responseType: string, key: string, answer: string, validation: string) => {
  const session = responseType === 'Simple' ? { response: answer } : { completeAnswer: answer };

  return (await outcome(question(responseType, key, validation), { id: '1', ...session } as any, EVALUATE as any))
    .score;
};

describe('letters MathLive saves as an operator name (PIE-1828)', () => {
  describe.each(['Simple', 'Advanced Multi'])('%s', (responseType) => {
    describe.each(['literal', 'symbolic'])('%s validation', (validation) => {
      it.each(TYPED)('a student typing %s', async (stored, typed) => {
        expect(await score(responseType, stored, typed, validation)).toBe(1);
      });

      // Items authored with MathLive hold the operator name as the key.
      it.each(TYPED)('an author typing %s as the key', async (stored, typed) => {
        expect(await score(responseType, typed, stored, validation)).toBe(1);
      });

      it('still tells units and numbers apart', async () => {
        expect(await score(responseType, '5cm', '5\\operatorname{\\mathrm{mm}}', validation)).toBe(0);
        expect(await score(responseType, '5cm', '6\\operatorname{\\mathrm{cm}}', validation)).toBe(0);
        expect(await score(responseType, '5\\operatorname{\\mathrm{cm}}', '5', validation)).toBe(0);
      });

      // The letters must not join a command before them: `\pi` and `cm`, not `\picm`.
      it('keeps the letters apart from a command before them', async () => {
        expect(await score(responseType, '2\\pi cm', '2\\pi\\operatorname{\\mathrm{cm}}', validation)).toBe(1);
      });

      it('still matches a key that is itself an operator name', async () => {
        const key = '\\operatorname{lcm}(4,6)';

        expect(await score(responseType, key, key, validation)).toBe(1);
      });

      // math-validation reads `5min` as 5, the unit mi (miles) and n, and dropped the n, so an answer in
      // miles matched a key in minutes. MathQuill keys hold `5min`, and MathLive saves `mi` as an
      // operator name, which reached that comparison once its letters were read.
      it.each(MILES_NOT_MINUTES)('tells %s from %s, both ways', async (key, answer) => {
        expect(await score(responseType, key, answer, validation)).toBe(0);
        expect(await score(responseType, answer, key, validation)).toBe(0);
      });

      it.each(SAME_MINUTES)('still matches %s with %s, both ways', async (key, answer) => {
        expect(await score(responseType, key, answer, validation)).toBe(1);
        expect(await score(responseType, answer, key, validation)).toBe(1);
      });

      it.each(UNIT_AND_FACTOR_OTHER_NUMBER)('tells %s from %s, both ways', async (key, answer) => {
        expect(await score(responseType, key, answer, validation)).toBe(0);
        expect(await score(responseType, answer, key, validation)).toBe(0);
      });

      it.each(UNIT_AND_FACTOR_SAME)('still matches %s with %s, both ways', async (key, answer) => {
        expect(await score(responseType, key, answer, validation)).toBe(1);
        expect(await score(responseType, answer, key, validation)).toBe(1);
      });
    });
  });
});

describe('operatorNamesAsLetters', () => {
  it.each([
    ['5\\operatorname{\\mathrm{cm}}^2', '5cm^2'],
    ['ma\\operatorname{\\mathrm{th}}', 'math'],
    ['\\operatorname{ch}', 'ch'],
    // After a control word the letters take a space; after a line break `\\` they need none.
    ['2\\pi\\operatorname{\\mathrm{cm}}', '2\\pi cm'],
    ['\\\\ab\\operatorname{c}', '\\\\abc'],
    // Only letters are an operator name here: `\operatorname{\mathrm{m/s}}` and an unclosed one stay.
    ['\\operatorname{\\mathrm{m/s}}', '\\operatorname{\\mathrm{m/s}}'],
    ['\\operatorname{ab', '\\operatorname{ab'],
  ])('writes %s as %s', (latex, expected) => {
    expect(operatorNamesAsLetters(latex)).toBe(expected);
  });

  // The session holds whatever was sent as the answer, so its length has no bound.
  it('reads a long answer in linear time', () => {
    const answers = [
      `\\operatorname{${'a'.repeat(100_000)}`,
      `\\${'a'.repeat(100_000)}\\operatorname{b}`,
      '\\operatorname{\\mathrm{ab}}'.repeat(5_000),
      `${'\\'.repeat(100_000)}a\\operatorname{b}`,
    ];
    const start = performance.now();

    for (const answer of answers) operatorNamesAsLetters(answer);

    expect(performance.now() - start).toBeLessThan(200);
  });
});
