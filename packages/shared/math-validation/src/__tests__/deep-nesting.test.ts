import { LatexToAst } from '../conversion/latex-to-ast.js';
import { ParseError } from '../conversion/error.js';
import type { Opts } from '../options.js';
import { latexEqual } from '../index.js';
import { LIMIT_MS, timedLatexEqual, timeText } from './latex-equal-fixtures.js';

const nested = (open: string, inner: string, close: string, n: number) =>
  open.repeat(n) + inner + close.repeat(n);

// The same limit as the fixtures, on CPU time for the same reason.
const cpuMs = (run: () => unknown) => {
  const cpu = process.cpuUsage();
  try {
    run();
  } catch {
    // only the time counts here
  }
  const { user, system } = process.cpuUsage(cpu);
  return (user + system) / 1000;
};

// Unfinished expressions nested deep, as repeated presses of the fraction or bracket key leave them.
const unfinished: [string, string][] = [
  ['empty fractions, 18 deep', nested('\\frac{', '', '}{}', 18)],
  ['empty fractions, 63 deep', nested('\\frac{', '', '}{}', 63)],
  ['a fraction before empty fractions', `\\frac{1}{6}${nested('\\frac{', '', '}{}', 55)}`],
  ['empty fractions around a variable', nested('\\frac{', 'x', '}{}', 40)],
  [
    'empty fractions with products',
    `\\frac{1}{6}${nested('\\frac{', '\\cdot\\cdot\\cdot', '}{}', 48)}`,
  ],
  ['fractions with comparison signs', `8${nested('\\frac{\\gt', '2', '}{}', 37)}`],
  ['empty brackets', nested('\\left(', '', '\\right)', 40)],
  ['empty fractions after a bar', `|${nested('\\frac{', '', '}{}', 40)}`],
  ['empty fractions with bars', `|x|+${nested('\\frac{', '', '|}{}', 40)}`],
];

const keys = ['\\frac{1}{6}', 'x', '21'];

const modes: [string, Opts][] = [
  ['symbolic', { mode: 'symbolic' }],
  ['literal', { mode: 'literal' }],
  ['literal by value', { mode: 'literal', literal: { compareNumbersByValue: true } }],
  [
    'literal ignoring order',
    { mode: 'literal', literal: { ignoreOrder: true, allowTrailingZeros: true } },
  ],
];

const calls = unfinished.flatMap(([name, answer]) =>
  keys.flatMap((key) =>
    modes.flatMap(([mode, opts]) => [
      { title: `${name} vs ${key}, ${mode}`, a: answer, b: key, opts },
      { title: `${key} vs ${name}, ${mode} (rev)`, a: key, b: answer, opts },
    ])
  )
);

describe('unfinished expressions nested deep', () => {
  it.each(calls)('$title', ({ a, b, opts }) => {
    const call = timedLatexEqual(a, b, opts);
    expect(call.cpuMs, timeText(call)).toBeLessThan(LIMIT_MS);
    // The parser can't read them, so they throw or, compared by value, don't match.
    if ('error' in call) {
      expect(call.error).toBeInstanceOf(ParseError);
    } else {
      expect(call.verdict).toBe(false);
    }
  });
});

// Expressions with a bar read as an operator, which the parser reads after a first reading fails.
const bars: [string, (n: number) => string][] = [
  ['bars before roots', (n) => nested('x|\\sqrt{', 'x', '}', n)],
  ['bars in fractions', (n) => nested('\\frac{x|', 'x', '}{1}', n)],
  ['bars before fractions', (n) => nested('x|\\frac{1}{', 'x', '}', n)],
  ['bars before brackets', (n) => nested('x|(', 'x', ')', n)],
];

describe('statements nested deep that are read with a bar as an operator', () => {
  const lta = new LatexToAst();

  it.each(bars)('reads %s', (_, write) => {
    for (const n of [20, 60, 200]) {
      let tree: unknown;
      const time = cpuMs(() => {
        tree = lta.convert(write(n));
      });
      expect(time, `${n} deep`).toBeLessThan(LIMIT_MS);
      expect(JSON.stringify(tree), `${n} deep`).toContain('"|"');
    }
  });

  it('compares them in time', () => {
    for (const n of [16, 18, 60]) {
      const answer = nested('a|\\frac{', 'x', '}{1}', n);
      const time = cpuMs(() => latexEqual(answer, 'x', { mode: 'symbolic' }));
      expect(time, `${n} deep`).toBeLessThan(LIMIT_MS);
    }
  });
});

describe('the parser reads a statement the same after an earlier reading', () => {
  // Each result is what the parser gave for the input before statements were remembered.
  const read = (input: string, opts?: ConstructorParameters<typeof LatexToAst>[0]) => {
    try {
      return new LatexToAst(opts).convert(input);
    } catch (error) {
      return error;
    }
  };

  it.each([
    ['x|\\sqrt{x|\\sqrt{x}}', ['|', 'x', ['apply', 'sqrt', ['|', 'x', ['apply', 'sqrt', 'x']]]]],
    ['\\frac{x|\\frac{x|1}{1}}{1}', ['/', ['|', 'x', ['/', ['|', 'x', 1], 1]], 1]],
    ['x|\\frac{1}{x|\\frac{1}{x}}', ['|', 'x', ['/', 1, ['|', 'x', ['/', 1, 'x']]]]],
    ['[(a,b)]', ['brackets', 'a', 'b']],
    ['[[(a,b)],c]', ['brackets', ['brackets', 'a', 'b'], 'c']],
  ])('reads %s', (input, tree) => {
    expect(read(input)).toEqual(tree);
  });

  it.each([
    ['\\frac{\\frac{}{}}{}', "Invalid location of '}'", 13],
    ['\\frac{\\frac{x}{}}{}', "Invalid location of '}'", 16],
  ])('fails on %s where the first reading failed', (input, message, location) => {
    const error = read(input) as ParseError;
    expect(error).toBeInstanceOf(ParseError);
    expect(error.message).toBe(message);
    expect(error.location).toBe(location);
  });

  // A `missingFactor` that returns a value goes on reading from where the statement failed, so a
  // statement that is read again must leave the parser at the same place.
  it.each([
    ['\\frac{\\frac{}{}}{}', ['/', ['/', 0, 0], 0]],
    ['\\left(\\left(\\right)\\right)', 0],
    ['\\frac{1}{6}\\frac{\\frac{}{}}{}', ['*', ['/', 1, 6], ['/', ['/', 0, 0], 0]]],
  ])('reads %s with a missing factor given a value', (input, tree) => {
    expect(read(input, { missingFactor: () => 0 })).toEqual(tree);
  });

  it('does not keep statements from one conversion to the next', () => {
    const lta = new LatexToAst();
    expect(() => lta.convert('\\frac{\\frac{}{}}{}')).toThrow(ParseError);
    expect(lta.convert('x|\\sqrt{x}')).toEqual(['|', 'x', ['apply', 'sqrt', 'x']]);
    expect(() => lta.convert('\\frac{x}{')).toThrow(ParseError);
    expect(lta.convert('\\frac{x}{2}')).toEqual(['/', 'x', 2]);
  });
});

describe('the symbolic mode on expressions nested deep', () => {
  const symbolic = { mode: 'symbolic' as const };

  // x halved n times, and the same with the first half written as a product
  const halves = (n: number) => `x${'\\div 2'.repeat(n)}`;
  const halvedOnce = (n: number) => `x\\cdot\\frac{1}{2}${'\\div 2'.repeat(n - 1)}`;

  const sines = (n: number, variable = 'x') => nested('\\sin\\left(x+', variable, '\\right)', n);

  // `inner` swapped to the left of the term, which is the same sum
  const wrapped = (wrap: (inner: string, swap: boolean) => string, n: number, last: string) => {
    const [a, b] = [false, true].map((swap) => {
      let text = last;
      for (let i = 0; i < n; i++) {
        text = wrap(text, swap);
      }
      return text;
    });
    return [a, b] as const;
  };

  const sum = (inner: string, swap: boolean) => (swap ? `${inner}+x` : `x+${inner}`);

  const equalPairs: [string, string, string][] = [
    ...[16, 20, 31].map((n): [string, string, string] => [
      `a quotient of ${n} divisions`,
      halves(n),
      halvedOnce(n),
    ]),
    ...[9, 16, 20, 40].flatMap((n) => {
      const [a, b] = wrapped((i, swap) => `\\sin\\left(${sum(i, swap)}\\right)`, n, '1');
      const [c, d] = wrapped((i, swap) => `\\sqrt{${sum(i, swap)}}`, n, '1');
      const [e, f] = wrapped((i, swap) => `\\frac{${sum(i, swap)}}{x-1}`, n, '1');
      const [g, h] = wrapped((i, swap) => `\\left|${sum(i, swap)}\\right|`, n, '1');
      return [
        [`sines nested ${n} deep`, a, b],
        [`roots nested ${n} deep`, c, d],
        [`fractions of sums nested ${n} deep`, e, f],
        [`absolute values nested ${n} deep`, g, h],
      ] as [string, string, string][];
    }),
    ...[5, 8, 12].map((n): [string, string, string] => {
      const [a, b] = wrapped((i, swap) => `\\frac{1}{${sum(i, swap)}}`, n, 'x');
      return [`a continued fraction of ${n} levels`, a, b];
    }),
    ...[3, 4, 6].map((n): [string, string, string] => {
      const [a] = wrapped((i) => `(x+${i})^2`, n, '1');
      return [`powers of sums nested ${n} deep`, a, `${a}+0`];
    }),
    [
      'a degree 8 polynomial in Horner form and written out',
      '(((((((x+1)x+2)x+3)x+4)x+5)x+6)x+7)x+8',
      '1x^{8}+1x^{7}+2x^{6}+3x^{5}+4x^{4}+5x^{3}+6x^{2}+7x^{1}+8x^{0}',
    ],
  ];

  it.each(equalPairs)('matches equal expressions: %s', (_, a, b) => {
    for (const [x, y] of [
      [a, b],
      [b, a],
    ]) {
      const call = timedLatexEqual(x, y, symbolic);
      expect(call.cpuMs, timeText(call)).toBeLessThan(LIMIT_MS);
      expect('verdict' in call && call.verdict).toBe(true);
    }
  });

  const differentPairs: [string, string, string][] = [
    ['a quotient of 31 divisions and its start', `x${'\\div x'.repeat(31)}`, 'x'],
    ['halves, one fewer', halves(30), halves(29)],
    ...[9, 20, 40].map((n): [string, string, string] => [
      `sines nested ${n} deep, one with another variable`,
      sines(n),
      sines(n, 'y'),
    ]),
    ...[5, 6, 8, 12].map((n): [string, string, string] => {
      const [a] = wrapped((i) => `\\frac{1}{x+${i}}`, n, 'x');
      const [b] = wrapped((i) => `\\frac{1}{x+${i}}`, n, 'y');
      return [`continued fractions of ${n} levels, one with another variable`, a, b];
    }),
    ...[3, 4, 6].map((n): [string, string, string] => {
      const [a] = wrapped((i) => `(x+${i})^2`, n, '1');
      return [`powers of sums nested ${n} deep and one more`, a, `${a}+1`];
    }),
  ];

  it.each(differentPairs)('does not match different expressions: %s', (_, a, b) => {
    for (const [x, y] of [
      [a, b],
      [b, a],
    ]) {
      const call = timedLatexEqual(x, y, symbolic);
      expect(call.cpuMs, timeText(call)).toBeLessThan(LIMIT_MS);
      expect('verdict' in call && call.verdict).toBe(false);
    }
  });

  it('compares an equation of nested fractions that has the variable on both sides in time', () => {
    const [a] = wrapped((i, swap) => `\\frac{${sum(i, swap)}}{x-1}`, 6, '1');
    const [b] = wrapped((i, swap) => `\\frac{${sum(i, swap)}}{x-1}`, 6, 'y');
    for (const [x, y] of [
      [`y=${a}`, `y=${b}`],
      [`y=${b}`, `y=${a}`],
    ]) {
      const call = timedLatexEqual(x, y, symbolic);
      expect(call.cpuMs, timeText(call)).toBeLessThan(LIMIT_MS);
      expect('verdict' in call && call.verdict).toBe(false);
    }
  });

  // An answer can be made to need more work than a comparison may do, by adding terms that add up to
  // nothing. Past the limit the values at sample points decide, so a difference that is small next to
  // large values, or a value that is not defined, must not pass for equal.
  describe('with terms added that add up to nothing', () => {
    // the same sum written two ways, so that simplifying doesn't cancel them before the work is done
    const [sine, sineSwapped] = wrapped(
      (i, swap) => `\\sin\\left(${sum(i, swap)}\\right)`,
      40,
      '1'
    );
    const padding = `+${sine}-${sineSwapped}`;

    it.each([
      ['a difference that is small next to the values', '(x+1000)^{4}', '(x+1000)^{4}+1'],
      ['a decimal that is close to a fraction', '\\frac{2}{3}x', '0.666666666667x'],
      ['a value that is not defined', '\\tan(90°)-\\tan(90°)', '0'],
    ])('keeps apart %s', (_, a, b) => {
      for (const [x, y] of [
        [`${a}${padding}`, b],
        [b, `${a}${padding}`],
      ]) {
        const call = timedLatexEqual(x, y, symbolic);
        expect(call.cpuMs, timeText(call)).toBeLessThan(LIMIT_MS);
        expect('verdict' in call && call.verdict).toBe(false);
      }
    });

    it('matches an answer with such terms added to an equal one', () => {
      const call = timedLatexEqual(
        `\\frac{2}{3}x${padding}`,
        '\\left(\\frac{2}{3}\\right)x',
        symbolic
      );
      expect(call.cpuMs, timeText(call)).toBeLessThan(LIMIT_MS);
      expect('verdict' in call && call.verdict).toBe(true);
    });
  });

  // Equations, inequalities and lists are not compared at sample points, so one that takes more work
  // than a comparison may do is compared by its form. This is an accepted limit, not a verdict on the
  // mathematics: the rearranged equation below is equal, and the comparison does not find that.
  describe('an equation that needs more work than a comparison may do', () => {
    const [equation, rearranged] = wrapped(
      (i, swap) => `\\sin\\left(${sum(i, swap)}\\right)`,
      40,
      '1'
    ).map((side) => `y=${side}`);

    it('matches the same equation written with other spacing', () => {
      const call = timedLatexEqual(equation, equation.replace(/\\left\(/g, '\\left( '), symbolic);
      expect(call.cpuMs, timeText(call)).toBeLessThan(LIMIT_MS);
      expect('verdict' in call && call.verdict).toBe(true);
    });

    it('compares by form, so a rearranged equal equation does not match (accepted limit)', () => {
      const call = timedLatexEqual(equation, rearranged, symbolic);
      expect(call.cpuMs, timeText(call)).toBeLessThan(LIMIT_MS);
      expect('verdict' in call && call.verdict).toBe(false);
    });
  });
});
