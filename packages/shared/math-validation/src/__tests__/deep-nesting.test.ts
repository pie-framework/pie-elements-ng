import { LatexToAst } from '../conversion/latex-to-ast.js';
import { ParseError } from '../conversion/error.js';
import type { Opts } from '../options.js';
import { latexEqual } from '../index.js';
import { LIMIT_MS, timedLatexEqual, timeText } from './latex-equal-fixtures.js';

// 2x^{n}+3x^{n-1}+…+(n+1)x, and then n+2 unless the constant is left out
const polynomial = (degree: number, constant = true) =>
  [
    ...Array.from({ length: degree }, (_, i) =>
      degree - i === 1 ? `${i + 2}x` : `${i + 2}x^{${degree - i}}`
    ),
    ...(constant ? [`${degree + 2}`] : []),
  ].join('+');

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

// The limit for the symbolic comparisons below, which can use the whole work budget twice: once
// simplifying, and once at sample points when that runs out. Each takes 100 to 320 ms of CPU time on
// a developer machine (see WORK_BUDGET in symbolic/index.ts), and a CI runner is about three times
// slower, so the fixtures' limit leaves too little room. The budget is what bounds the work; this
// limit catches a comparison that is no longer bounded by it.
const BUDGET_LIMIT_MS = 3000;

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
      expect(call.cpuMs, timeText(call)).toBeLessThan(BUDGET_LIMIT_MS);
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
      expect(call.cpuMs, timeText(call)).toBeLessThan(BUDGET_LIMIT_MS);
      expect(call).toMatchObject({ verdict: false });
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
      expect(call.cpuMs, timeText(call)).toBeLessThan(BUDGET_LIMIT_MS);
      expect(call).toMatchObject({ verdict: false });
    }
  });

  it('keeps apart a value that is not defined and a large number, when nothing is multiplied out', () => {
    // as given, tan(90°) is the number 16331239353195370, which the values at sample points can't tell apart
    const a = '(x+1)^{8}+\\tan(90°)';
    const b = '(x+1)^{8}+16331239353195370';

    for (const [x, y] of [
      [a, b],
      [b, a],
    ]) {
      const call = timedLatexEqual(x, y, symbolic);
      expect(call.cpuMs, timeText(call)).toBeLessThan(BUDGET_LIMIT_MS);
      expect(call).toMatchObject({ verdict: false });
    }
  });

  // The values at sample points are also read from the answers as written, whose numbers print as
  // fractions: 2^{3} prints as 2/1 ^ 3/1, which reads as 2, and a division by 0.25 as / 1/4, which
  // divides by 4. The expressions are too large to multiply out; the equations need more work than a
  // comparison may do. Read so, 2^{x} would be 2 and x·2^{x} = 32x would be a multiple of x·2^{x} = 64x.
  describe('the values of answers as written', () => {
    const p13 = polynomial(13);

    it.each([
      ['a power of a number', '\\left(x+1\\right)^{8}+2^{3}', '\\left(x+1\\right)^{8}+2'],
      [
        'a division by a decimal',
        '\\frac{\\left(x+1\\right)^{8}}{0.25}',
        '\\frac{\\left(x+1\\right)^{8}}{4}',
      ],
      ['a decimal power', '\\left(x+1\\right)^{8}+x^{0.5}', '\\left(x+1\\right)^{8}+\\frac{x}{2}'],
      [
        'an equation with a power of a number',
        `x\\cdot2^{x}+${p13}=32x+${p13}`,
        `x\\cdot2^{x}+${p13}=64x+${p13}`,
      ],
      // past the limit, values at sample points can't tell these apart next to large values, so a
      // polynomial is compared exactly
      [
        'a fraction and a decimal close to it, next to large values',
        `\\frac{1}{3}x+${p13}`,
        `0.333333333333x+${p13}`,
      ],
      ['a number close to another, next to large values', p13, `${p13}+0.0000000000001`],
    ])('keeps apart %s', (_, a, b) => {
      for (const [x, y] of [
        [a, b],
        [b, a],
      ]) {
        const call = timedLatexEqual(x, y, symbolic);
        expect(call.cpuMs, timeText(call)).toBeLessThan(BUDGET_LIMIT_MS);
        expect(call).toMatchObject({ verdict: false });
      }
    });

    it.each([
      [
        'a number with trailing zeros',
        '\\left(x+1\\right)^{8}+2.50x',
        '\\left(x+1\\right)^{8}+2.5x',
      ],
      [
        'a decimal power and a fraction',
        '\\left(x+1\\right)^{8}+x^{0.5}',
        '\\left(x+1\\right)^{8}+x^{\\frac{1}{2}}',
      ],
      [
        'a division by a decimal and a product',
        '\\frac{\\left(x+1\\right)^{8}}{0.25}',
        '4\\left(x+1\\right)^{8}',
      ],
      [
        'an equation with a power of a number, multiplied by 2',
        `2^{x}+${p13}=32+${p13}`,
        `2^{x+1}+2\\left(${p13}\\right)=64+2\\left(${p13}\\right)`,
      ],
      [
        'a long polynomial and a decimal written as a sum',
        `${p13}+123456789.00001`,
        `${p13}+123456789+0.00001`,
      ],
      [
        'a long polynomial with its terms in another order and a fraction written another way',
        `${p13}+\\frac{1}{3}x`,
        `\\frac{x}{3}+${p13}`,
      ],
    ])('matches %s', (_, a, b) => {
      for (const [x, y] of [
        [a, b],
        [b, a],
      ]) {
        const call = timedLatexEqual(x, y, symbolic);
        expect(call.cpuMs, timeText(call)).toBeLessThan(BUDGET_LIMIT_MS);
        expect('verdict' in call && call.verdict).toBe(true);
      }
    });
  });

  // Terms that are numbers cost simplify little: it drops the zeros and adds up the numbers. So an
  // answer padded with them is compared as the same answer without them is, in the fixtures' time.
  describe('answers padded with numbers', () => {
    const zeros = (n: number) => '+0'.repeat(n);

    it.each([
      ['a chain of inequalities', `1<x${zeros(30)}<5`, `0<x-1${zeros(30)}<4`],
      ['an equation with a variable that cancels', `y+x${zeros(30)}=y`, `x${zeros(30)}=0`],
      ['an equation of numbers', `2+2${zeros(30)}=4`, `4${zeros(30)}=2+2`],
      ['an equation with a power of a number', '2^{x}=32', `2^{x}=32${zeros(20)}`],
    ])('matches %s', (_, a, b) => {
      for (const [x, y] of [
        [a, b],
        [b, a],
      ]) {
        const call = timedLatexEqual(x, y, symbolic);
        expect(call.cpuMs, timeText(call)).toBeLessThan(LIMIT_MS);
        expect('verdict' in call && call.verdict).toBe(true);
      }
    });

    it.each([
      ['a chain of inequalities', `1<x${zeros(30)}<5`, `1<x-1${zeros(30)}<4`],
      ['an equation with a power of a number', '2^{x}=32', `2^{x}=64${zeros(20)}`],
    ])('keeps apart %s', (_, a, b) => {
      for (const [x, y] of [
        [a, b],
        [b, a],
      ]) {
        const call = timedLatexEqual(x, y, symbolic);
        expect(call.cpuMs, timeText(call)).toBeLessThan(LIMIT_MS);
        expect(call).toMatchObject({ verdict: false });
      }
    });
  });

  // A plain expression that needs more work than a comparison may do is compared exactly, as a
  // polynomial with each fraction, root, power and function a part of its own: values at sample points
  // can't tell a difference that is small next to large values. With only numbers as parts, the exact
  // comparison decides.
  describe('an expression that needs more work than a comparison may do', () => {
    const p13 = polynomial(13);
    const p20 = polynomial(20);
    // p13 in y and in \theta
    const py = p13.replace(/x/g, 'y');
    const pt = p13.replace(/x/g, '\\theta ');
    const rational = '\\frac{1}{x^{2}-2x+1}+2x^{5}+3x^{4}+4x^{3}+5x^{2}+6x+7';
    // (x+2)^8 written out, and the same divided by x term by term
    const e8 = 'x^{8}+16x^{7}+112x^{6}+448x^{5}+1120x^{4}+1792x^{3}+1792x^{2}+1024x+256';
    const d8 = 'x^{7}+16x^{6}+112x^{5}+448x^{4}+1120x^{3}+1792x^{2}+1792x+1024+\\frac{256}{x}';

    it.each([
      ['a root of a number with a square taken out of it', `\\sqrt{8}+${p13}`, `2\\sqrt{2}+${p13}`],
      ['a root in a denominator', `\\frac{1}{\\sqrt{2}}+${p13}`, `\\frac{\\sqrt{2}}{2}+${p13}`],
      ['a Greek letter as a variable', `\\frac{1}{3}\\theta+${pt}`, `\\frac{\\theta}{3}+${pt}`],
      ['a factor that cancels', `\\frac{x^{2}}{x}+${p13}`, `x+${p13}`],
      [
        'a number with a trailing zero in a denominator',
        `\\frac{1}{x^{2}-2.0x+1}+${p13}`,
        `\\frac{1}{\\left(x-1\\right)^{2}}+${p13}`,
      ],
      ['a polynomial divided by x, and term by term', `\\frac{${e8}}{x}+${p13}`, `${d8}+${p13}`],
      [
        'terms in another order, with a function of a number',
        `\\sin(\\pi)+${p13}`,
        `${p13}+\\sin(\\pi)`,
      ],
      [
        'an ordered pair with the terms of an item in another order',
        `\\left(${p13}+1,${py}\\right)`,
        `\\left(1+${p13},${py}\\right)`,
      ],
      [
        'a number base written as a sum',
        `\\left(1+0.05\\right)^{t}+${p20}`,
        `\\left(1.05\\right)^{t}+${p20}`,
      ],
    ])('matches %s', (_, a, b) => {
      for (const [x, y] of [
        [a, b],
        [b, a],
      ]) {
        const call = timedLatexEqual(x, y, symbolic);
        expect(call.cpuMs, timeText(call)).toBeLessThan(BUDGET_LIMIT_MS);
        expect(call).toMatchObject({ verdict: true });
      }
    });

    it.each([
      ['a root and a decimal close to it', `\\sqrt{2}+${p13}`, `1.41421356237+${p13}`],
      ['\\pi and a decimal close to it', `\\pi x+${p13}`, `3.14159265359x+${p13}`],
      // read as the constants mathjs gives them, these would match
      [
        '\\phi as a variable and the golden ratio identity',
        `${rational}+\\phi^{2}`,
        `${rational}+\\phi+1`,
      ],
      ['\\tau as a variable and 2\\pi', `${rational}+\\tau`, `${rational}+2\\pi`],
      [
        'an ordered pair in the other order',
        `\\left(${p13},${py}\\right)`,
        `\\left(${py},${p13}\\right)`,
      ],
    ])('keeps apart %s', (_, a, b) => {
      for (const [x, y] of [
        [a, b],
        [b, a],
      ]) {
        const call = timedLatexEqual(x, y, symbolic);
        expect(call.cpuMs, timeText(call)).toBeLessThan(BUDGET_LIMIT_MS);
        expect(call).toMatchObject({ verdict: false });
      }
    });

    // each fraction is a part of its own, which converting takes work for, and the work of every
    // conversion is taken from the budget of the comparison
    it('compares an answer with many fractions of a long sum within its budget', () => {
      const variables = 'a+b+c+d+e+f+g+h+i+j+k+l+m+n+o+p+q+r+s+t+u+v+w';
      const fraction =
        '\\frac{1}{\\left(a+b+c+d+e+f+g+h+i+j+k+l+m+n+o+p+q+r+s+t+u+v+w+x+y+z+1\\right)^{4}}';
      const many = Array.from({ length: 80 }, () => fraction).join('+');
      for (const [x, y] of [
        [`${variables}=0`, `${variables}=${many}+1`],
        [`${variables}=${many}+1`, `${variables}=0`],
      ]) {
        const call = timedLatexEqual(x, y, symbolic);
        expect(call.cpuMs, timeText(call)).toBeLessThan(BUDGET_LIMIT_MS);
        expect(call).toMatchObject({ verdict: false });
      }
    });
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
        expect(call.cpuMs, timeText(call)).toBeLessThan(BUDGET_LIMIT_MS);
        expect(call).toMatchObject({ verdict: false });
      }
    });

    it('matches an answer with such terms added to an equal one', () => {
      const call = timedLatexEqual(
        `\\frac{2}{3}x${padding}`,
        '\\left(\\frac{2}{3}\\right)x',
        symbolic
      );
      expect(call.cpuMs, timeText(call)).toBeLessThan(BUDGET_LIMIT_MS);
      expect('verdict' in call && call.verdict).toBe(true);
    });
  });

  // An equation or an inequality that needs more work than a comparison may do is compared as given:
  // sorted, and otherwise by its left side less its right side, exactly when that is a polynomial, or
  // in three or more variables or an inequality in one, and at sample points otherwise. It still
  // matches an equal relation written another way, as one that needs less work does. The same equation
  // with other spacing has the same form, and matches before any of that work is done.
  describe('an equation or inequality that needs more work than a comparison may do', () => {
    const [sines, sinesSwapped] = wrapped(
      (i, swap) => `\\sin\\left(${sum(i, swap)}\\right)`,
      40,
      '1'
    );
    const equation = `y=${sines}`;

    it('matches the same equation written with other spacing', () => {
      const call = timedLatexEqual(equation, equation.replace(/\\left\(/g, '\\left( '), symbolic);
      expect(call.cpuMs, timeText(call)).toBeLessThan(BUDGET_LIMIT_MS);
      expect('verdict' in call && call.verdict).toBe(true);
    });

    const p10 = polynomial(10);
    const p13 = polynomial(13);
    const p16 = polynomial(16);
    const p20 = polynomial(20);
    // a long sum less itself, which adds up to nothing
    const zeroSum = `+${p13}-\\left(${p13}\\right)`;
    // p13 in y
    const py = p13.replace(/x/g, 'y');
    const numbers = Array.from({ length: 35 }, (_, i) => i + 1).join('+');
    // (x-1)(x-2)…(x-8), and the same written out
    const product = Array.from({ length: 8 }, (_, i) => `\\left(x-${i + 1}\\right)`).join('');
    const writtenOut =
      'x^{8}-36x^{7}+546x^{6}-4536x^{5}+22449x^{4}-67284x^{3}+118124x^{2}-109584x+40320';

    it.each([
      ['the terms of each sum in the other order', equation, `y=${sinesSwapped}`],
      // a function is a part of its own, which the exact comparison matches to the same one
      ['an equation of sines multiplied by 2', equation, `2y=2\\left(${sines}\\right)`],
      [
        'an absolute value and a sum worked out',
        `\\left|x\\right|+${p13}=3+2`,
        `\\left|x\\right|+${p13}=5`,
      ],
      // a root of a number is a number times the root of a whole number, whose powers are worked out
      [
        'a root of a perfect square, in an inequality in one variable',
        `\\sqrt{4}x+${p13}>0`,
        `2x+${p13}>0`,
      ],
      [
        'a root squared, in an inequality in one variable',
        `\\sqrt{2}\\sqrt{2}x+${p13}>0`,
        `2x+${p13}>0`,
      ],
      ['a variable that cancels on one side', `y+${p13}>y`, `${p13}>0`],
      ['a chain of inequalities divided by 2', `1<2x${zeroSum}<10`, `\\frac{1}{2}<x${zeroSum}<5`],
      [
        'a chain of inequalities divided by -2',
        `1<-2x${zeroSum}<10`,
        `-5<x${zeroSum}<-\\frac{1}{2}`,
      ],
      [
        'a fraction with a hole away from the solution',
        `\\frac{x^{2}-4}{x-2}+${p13}=5+${p13}`,
        `x+${p13}=3+${p13}`,
      ],
      ['the sides in the other order', `y=${p16}`, `${p16}=y`],
      [
        'a number moved to the other side',
        'y-11=2x^{9}+3x^{8}+4x^{7}+5x^{6}+6x^{5}+7x^{4}+8x^{3}+9x^{2}+10x',
        'y=2x^{9}+3x^{8}+4x^{7}+5x^{6}+6x^{5}+7x^{4}+8x^{3}+9x^{2}+10x+11',
      ],
      ['each side multiplied by 2', `2y=2\\left(${p13}\\right)`, `y=${p13}`],
      ['an inequality written with the other sign', `y>${p13}`, `${p13}<y`],
      [
        'an inequality with a number moved to the other side',
        `y>${p13}`,
        `y-15>${polynomial(13, false)}`,
      ],
      ['a chain of inequalities written the other way', `1<${p20}<5`, `5>${p20}>1`],
      ['a long sum of numbers worked out', `x+${numbers}=0`, 'x=-630'],
      [
        'a large number in a long sum worked out',
        `x+${numbers}+1000000000000=0`,
        'x=-1000000000630',
      ],
      ['a product of eight factors written out', `y=${product}`, `y=${writtenOut}`],
      ['an inequality of a product written out', `y>${product}`, `y>${writtenOut}`],
      ['the roots of a product written out', `${product}=0`, `${writtenOut}=0`],
      [
        'an equation in three variables with a number moved to the other side',
        `z=${p13}+y`,
        `z-15=${polynomial(13, false)}+y`,
      ],
      [
        'an inequality in three variables written the other way',
        `z>${p10}+y`,
        `${polynomial(10, false)}+y<z-12`,
      ],
      [
        'an inequality past the 24th degree with a number moved to the other side',
        'x^{25}+2x^{13}+3x^{12}+4x^{11}+5x^{10}+6x^{9}+7x^{8}+8x^{7}+9x^{6}+10x^{5}+11x^{4}+12x^{3}+13x^{2}+14x+15>0',
        'x^{25}+2x^{13}+3x^{12}+4x^{11}+5x^{10}+6x^{9}+7x^{8}+8x^{7}+9x^{6}+10x^{5}+11x^{4}+12x^{3}+13x^{2}+14x>-15',
      ],
      [
        'a fraction kept as it is, in three variables',
        `z=\\frac{x}{y}+${p10}`,
        `z-12=\\frac{x}{y}+${polynomial(10, false)}`,
      ],
      [
        'a fraction kept as it is and a large number moved, in three variables',
        `z=\\frac{x}{y}+${p10}+10000000000000`,
        `z-10000000000000=\\frac{x}{y}+${p10}`,
      ],
      [
        'a fraction kept as it is, in an inequality in one variable',
        `\\frac{1}{x}+${p13}>0`,
        `\\frac{1}{x}+${polynomial(13, false)}>-15`,
      ],
      // a fraction, a root or a power written another way
      [
        'a fraction written as a number times a fraction, in an inequality in one variable',
        `\\frac{2}{x}+${p13}>0`,
        `2\\cdot\\frac{1}{x}+${p13}>0`,
      ],
      [
        'a negative power written as a fraction, in an inequality in one variable',
        `x^{-1}+${p13}>0`,
        `\\frac{1}{x}+${p13}>0`,
      ],
      [
        'a fraction written as a number times a fraction, in three variables',
        `z=\\frac{2}{y}+${p13}`,
        `z=2\\cdot\\frac{1}{y}+${p13}`,
      ],
      ['a fraction split in two', `\\frac{x+1}{x}+${p13}>0`, `1+\\frac{1}{x}+${p13}>0`],
      ['a factor that cancels', `\\frac{x^{2}}{x}+${p13}>0`, `x+${p13}>0`],
      [
        'a fraction with a sum below the bar written as a negative power',
        `\\frac{2}{x+1}+${p13}>0`,
        `2\\left(x+1\\right)^{-1}+${p13}>0`,
      ],
      [
        'a fraction with a sum below the bar, reduced',
        `\\frac{4}{2x+2}+${p13}>0`,
        `\\frac{2}{x+1}+${p13}>0`,
      ],
      ['a decimal power written as a fraction', `x^{0.5}+${p13}>0`, `x^{\\frac{1}{2}}+${p13}>0`],
      ['a square root written as a power', `z=\\sqrt{y}+${p13}`, `z=y^{0.5}+${p13}`],
      [
        'a negative decimal power written as a fraction',
        `z=y^{-0.5}+${p13}`,
        `z=\\frac{1}{y^{0.5}}+${p13}`,
      ],
      ['a number with trailing zeros', `z=2.50y+${p13}`, `z=2.5y+${p13}`],
      ['a negative variable exponent', `z=2^{-y}+${p13}`, `z=\\frac{1}{2^{y}}+${p13}`],
      [
        'a number base written as a sum',
        `z=750\\left(1.5\\right)^{y}+${p13}`,
        `z=750\\left(1+0.5\\right)^{y}+${p13}`,
      ],
      // compared at sample points, as the symbolic mode compares a relation with a variable exponent
      ['a number taken out of a power', `2^{x+1}+${p13}>0`, `2\\cdot2^{x}+${p13}>0`],
      ['two relations whose sides are the same', `a+${p13}=a+${p13}`, `2a+${p13}=2a+${p13}`],
      ['a decimal written as a sum', `y=${p13}+123456789.00001`, `y=${p13}+123456789+0.00001`],
      [
        '\\pi, as a variable of its own',
        `z=\\frac{\\pi}{y}+${p16}`,
        `z=\\pi\\cdot\\frac{1}{y}+${p16}`,
      ],
      // the same number on both sides less the other, as the symbolic mode matches when it simplifies
      [
        'two equations without solutions whose sides differ by the same number',
        `x+${p13}+1=x+${p13}`,
        `${p13}+x+1=${p13}+x`,
      ],
      // the large terms cancel, which values at sample points read as noise
      [
        'a fraction that cancels, with large terms on both sides',
        `\\frac{x^{2}+x}{x}-1+${p13}=${p13}`,
        `3x+${p13}=${p13}`,
      ],
    ])('matches an equal relation: %s', (_, a, b) => {
      for (const [x, y] of [
        [a, b],
        [b, a],
      ]) {
        const call = timedLatexEqual(x, y, symbolic);
        expect(call.cpuMs, timeText(call)).toBeLessThan(BUDGET_LIMIT_MS);
        expect('verdict' in call && call.verdict).toBe(true);
      }
    });

    it.each([
      ['a number added', `y=${p13}`, `y=${p13}+1`],
      ['one side doubled', `y=${p13}`, `${p13}=2y`],
      ['the sign turned around', `y>${p13}`, `y<${p13}`],
      ['a strict and a non-strict sign', `y>${p13}`, `y\\ge ${p13}`],
      ['both sides negated, the sign not turned', `y>${p13}`, `-y>-\\left(${p13}\\right)`],
      ['another solution', `x+${numbers}=0`, 'x=-631'],
      // the values at sample points can't tell these apart, so a polynomial is compared exactly
      [
        'another solution, next to a large number',
        `x+${numbers}+1000000000000=0`,
        'x=-1000000000631',
      ],
      [
        'another inequality, next to a large number',
        `x+${numbers}+1000000000000>0`,
        'x>-1000000000631',
      ],
      [
        'another equation in two variables, next to a large number',
        `y=x+${numbers}+1000000000000`,
        'y-1000000000631=x',
      ],
      ['a product and another number written out', `y=${product}`, `y=${writtenOut}+1`],
      ['another variable in an equation of sines', equation, `y=${sines.replace(/x/g, 'z')}`],
      ['another equation in three variables', `z=${p13}+y`, `z-16=${polynomial(13, false)}+y`],
      // values at sample points can't tell these apart next to a large polynomial, so they are read exactly
      ['\\pi and a decimal close to it', `\\pi x+${p13}=${p13}+1`, `3.141592654x+${p13}=${p13}+1`],
      [
        'a chain of inequalities divided by -2 without its signs turned',
        `1<-2x${zeroSum}<10`,
        `\\frac{1}{2}<x${zeroSum}<5`,
      ],
      // x = 2 is no solution where the denominator is zero
      [
        'a fraction with a hole at the solution',
        `\\frac{x^{2}-4}{x-2}+${p13}=4+${p13}`,
        `x+${p13}=2+${p13}`,
      ],
      // A left side less right side that is a number has no solutions, or every number: it matches only
      // the same number, as the symbolic mode matches it when it simplifies, not another number, nor a
      // multiple by a variable, which values at sample points can't tell from a number.
      ['two equations without solutions', `x+${numbers}=x`, 'x=x+5'],
      [
        'an equation in two variables and one without solutions',
        `x^{2}+${py}=${py}`,
        `x+${py}+1=x+${py}`,
      ],
      [
        'two equations without solutions, with a fraction',
        `\\frac{2}{x}+${p13}+1=\\frac{2}{x}+${p13}`,
        `\\frac{3}{x}+${p13}=\\frac{3}{x}+${p13}+7`,
      ],
      [
        'two equations without solutions, with a root',
        `\\sqrt{x}+${p13}=\\sqrt{x}+${p13}+1`,
        `\\sqrt{x}+${p13}+2=\\sqrt{x}+${p13}`,
      ],
      [
        'two equations without solutions, one with a number past the safe integers',
        `x+${p13}+12345678901234567=x+${p13}`,
        `x+${p13}=x+${p13}+5`,
      ],
      [
        'another inequality past the 24th degree',
        `x^{25}+${p13}>0`,
        `x^{25}+${polynomial(13, false)}>-16`,
      ],
      [
        'an inequality past the 24th degree with the sign turned around',
        `x^{25}+${p13}>0`,
        `x^{25}+${polynomial(13, false)}<-15`,
      ],
      [
        'another equation with a fraction in three variables',
        `z=\\frac{x}{y}+${p10}`,
        `z-13=\\frac{x}{y}+${polynomial(10, false)}`,
      ],
      // nor can they tell these apart, so a fraction is compared exactly too
      [
        'another equation with a fraction, next to a large number',
        `z=\\frac{x}{y}+${p10}+10000000000000`,
        `z-1=\\frac{x}{y}+${p10}+10000000000000`,
      ],
      [
        'another inequality with a fraction in one variable',
        `\\frac{1}{x}+${p13}>0`,
        `\\frac{1}{x}+${polynomial(13, false)}>-16`,
      ],
      [
        'another inequality with a fraction in one variable, next to a large number',
        `\\frac{1}{x}+${p13}+10000000000000>0`,
        `\\frac{1}{x}+${p13}+10000000000000>1`,
      ],
      [
        'another inequality with a fraction written another way, next to a large number',
        `\\frac{2}{x}+${p13}+10000000000000>0`,
        `2\\cdot\\frac{1}{x}+${p13}+10000000000000>1`,
      ],
      ['another fraction', `\\frac{2}{x}+${p13}>0`, `\\frac{3}{x}+${p13}>0`],
      ['another negative power', `x^{-1}+${p13}>0`, `x^{-2}+${p13}>0`],
      [
        'an inequality with a fraction and the sign turned',
        `\\frac{2}{x}+${p13}<0`,
        `\\frac{2}{x}+${p13}>0`,
      ],
      [
        'an inequality multiplied by its variable',
        `2+x\\left(${p13}\\right)>0`,
        `\\frac{2}{x}+${p13}>0`,
      ],
      ['another sum below the fraction bar', `\\frac{2}{x+1}+${p13}>0`, `\\frac{2}{x-1}+${p13}>0`],
      [
        'a sum and its square below the fraction bar',
        `\\frac{2}{\\left(x+1\\right)^{2}}+${p13}>0`,
        `\\frac{2}{x+1}+${p13}>0`,
      ],
      [
        'a sum below the fraction bar with its sign turned',
        `\\frac{2}{-x-1}+${p13}>0`,
        `\\frac{2}{x+1}+${p13}>0`,
      ],
      // a removable hole keeps two forms apart, as the symbolic mode keeps them when it simplifies
      [
        'a sum that cancels below the fraction bar',
        `\\frac{\\left(x+1\\right)^{2}}{x+1}+${p13}>0`,
        `x+1+${p13}>0`,
      ],
      ['another decimal power', `z=y^{-0.5}+${p13}`, `z=y^{0.5}+${p13}`],
      ['another number with trailing zeros', `z=2.50y+${p13}`, `z=2.05y+${p13}`],
      ['another variable exponent', `2^{x+1}+${p13}>0`, `2^{x}+${p13}>0`],
      [
        'a relation whose sides are the same and one whose sides are not',
        `a+${p13}=a+${p13}`,
        `a+${p13}=1+${p13}`,
      ],
      // the root is not a real number where x is negative, and x is
      [
        'a square root squared and the number under it',
        `y=\\left(\\sqrt{x}\\right)^{2}+${p13}`,
        `y=x+${p13}`,
      ],
    ])('does not match a different relation: %s', (_, a, b) => {
      for (const [x, y] of [
        [a, b],
        [b, a],
      ]) {
        const call = timedLatexEqual(x, y, symbolic);
        expect(call.cpuMs, timeText(call)).toBeLessThan(BUDGET_LIMIT_MS);
        expect(call).toMatchObject({ verdict: false });
      }
    });

    // The symbolic mode doesn't solve a ≠ at any size, so an equal one in another form that sorting
    // doesn't match doesn't match.
    it.each([['a ≠', `y\\ne ${p13}`, `2y\\ne 2\\left(${p13}\\right)`]])(
      'compares %s that sorting does not match by its form (accepted limit)',
      (_, a, b) => {
        const call = timedLatexEqual(a, b, symbolic);
        expect(call.cpuMs, timeText(call)).toBeLessThan(BUDGET_LIMIT_MS);
        expect(call).toMatchObject({ verdict: false });
      }
    );
  });
});
