import { AstToMathJs } from '../conversion/ast-to-mathjs.js';
import { LatexToAst } from '../conversion/latex-to-ast.js';
import { numeric } from '../mathjs.js';
import {
  haveSameZeros,
  type Polynomial,
  rationalValue,
  scaledKey,
  toLaurentPolynomial,
  toPolynomial,
} from '../symbolic/polynomial.js';
import { getVariables } from '../symbolic/utils.js';

const lta = new LatexToAst();
const atm = new AstToMathJs();

const node = (latex: string) => atm.convert(lta.convert(latex));

const variablesOf = (latex: string[]) =>
  [...new Set(latex.flatMap((l) => getVariables(node(l))))].sort();

const sameZeros = (first: string[], second: string[]) => {
  const variables = variablesOf([...first, ...second]);
  const polynomials = (latex: string[]) =>
    latex.map((l) => toPolynomial(node(l), variables) as Polynomial);
  return haveSameZeros(polynomials(first), polynomials(second), variables);
};

describe('toPolynomial', () => {
  it.each([
    'x^{3}+2x^{2}',
    '(x+1)^{24}',
    'x^{2}y-3xy+\\frac{y}{2}',
    '\\frac{x}{3}+2^{-1}',
    '0.1x+0.25',
    '0.0001x+1',
    '(a+b+c+d)^{3}',
  ])('%s is a polynomial', (latex) => {
    const n = node(latex);
    expect(toPolynomial(n, getVariables(n))).toBeDefined();
  });

  it.each([
    '\\sqrt{x}',
    '\\left|x\\right|',
    '\\frac{1}{x}',
    'x^{-1}',
    'x^{0.5}',
    'x^{y}',
    '2^{x}',
    '\\sin x',
    // past the degree and term limits
    'x^{25}',
    '(x+1)^{30}',
    '(a+b+c+d+e+f)^{4}',
    // past the safe integers
    '10^{16}x',
    '2^{100}x+1',
  ])('%s is not', (latex) => {
    const n = node(latex);
    expect(toPolynomial(n, getVariables(n))).toBeUndefined();
  });

  it('reads decimals as the decimals they are written as', () => {
    expect(sameZeros(['0.1x+0.2'], ['x+2'])).toBe(true);
    expect(sameZeros(['0.1x+0.2'], ['x+2.000001'])).toBe(false);
  });

  // the Fraction for 123456789.00001 holds its binary value, 8285044862878367/2^26, which fits in the
  // safe integers, as the Fraction for 0.00001 doesn't
  it('reads a decimal whose binary value fits in the safe integers as the decimal too', () => {
    const terms = (latex: string) => [...(toPolynomial(node(latex), []) ?? new Map()).values()];
    expect(terms('123456789.00001')).toEqual(terms('123456789+0.00001'));
    expect(terms('123456789.00001')).toEqual([
      { exponents: [], coefficient: [12345678900001, 100000] },
    ]);
  });

  it('reads plain numbers too', () => {
    const [first, second] = [numeric.parse('1e-7 * x + 2'), numeric.parse('x + 20000000')];
    expect(
      haveSameZeros(
        [toPolynomial(first, ['x']) as Polynomial],
        [toPolynomial(second, ['x']) as Polynomial],
        ['x']
      )
    ).toBe(true);
  });
});

describe('haveSameZeros', () => {
  it.each([
    [['x', 'x+2'], ['x^{3}+2x^{2}']],
    [['x-1'], ['x^{2}-2x+1']],
    [['x^{2}-1'], ['x-1', 'x^{2}-1']],
    [['x^{24}-1'], ['x^{12}-1', 'x^{12}+1']],
    [['(x+1)^{24}'], ['x+1']],
    [['x^{2}y'], ['x', 'y']],
    [['x^{3}y+2x^{2}y'], ['x', 'y', 'x+2']],
    [['x^{2}+2xy+y^{2}'], ['x+y']],
    [
      Array.from({ length: 30 }, (_, i) => `x+${i + 1}`),
      Array.from({ length: 30 }, (_, i) => `${i + 1}+x`),
    ],
    [[], []],
  ])('%j and %j are zero at the same values', (first, second) => {
    expect(sameZeros(first, second)).toBe(true);
    expect(sameZeros(second, first)).toBe(true);
  });

  it.each([
    [['x-1'], []],
    [['x'], ['x+1']],
    [['x(x+2)'], ['x(x-2)']],
    [['x^{3}+2x^{2}'], ['x^{2}']],
    [['x^{3}y+2x^{2}y'], ['x^{2}y']],
    // zeros are compared over the complex numbers, where x^2+2 has two
    [['x^{2}+1'], ['x^{2}+1', 'x^{2}+2']],
  ])('%j and %j are not', (first, second) => {
    expect(sameZeros(first, second)).toBe(false);
    expect(sameZeros(second, first)).toBe(false);
  });

  it.each([
    [['(x+2y)^{12}+3x'], ['(x-y)^{12}+y']],
    [['(x+y+z)^{12}+x'], ['(x-y+z)^{12}+y']],
    [
      ['(a+b+c+d)^{4}+1', '(a-b)^{3}+c'],
      ['(a+b+c-d)^{4}+2', '(a+b)^{3}-c'],
    ],
  ])('gives up quickly on %j and %j', (first, second) => {
    const start = performance.now();
    expect(sameZeros(first, second)).toBeUndefined();
    expect(performance.now() - start).toBeLessThan(1000);
  });
});

describe('toLaurentPolynomial', () => {
  const termsOf = (latex: string, variables: string[]) => {
    const p = toLaurentPolynomial(node(latex), variables);
    return (
      p &&
      [...p.values()]
        .map(({ exponents, coefficient }) => `${coefficient.join('/')} ${exponents.join(',')}`)
        .sort()
    );
  };

  it.each([
    ['\\frac{2}{x}', '2\\cdot\\frac{1}{x}'],
    ['\\frac{2}{x}', '2x^{-1}'],
    ['\\frac{2}{x}', '\\frac{4}{2x}'],
    ['\\frac{3}{x^{2}}', '3x^{-2}'],
    ['\\frac{x+1}{x}', '1+\\frac{1}{x}'],
    ['\\frac{1}{xy}', '\\frac{1}{x}\\cdot\\frac{1}{y}'],
    ['\\left(x^{2}\\right)^{-1}', '\\frac{1}{x^{2}}'],
    // 1/x has degree 0, as a number has, and is still not one
    ['\\frac{1}{x^{-1}}', 'x'],
  ])('reads %s as %s', (a, b) => {
    const variables = variablesOf([a, b]);
    expect(termsOf(a, variables)).toBeDefined();
    expect(termsOf(a, variables)).toEqual(termsOf(b, variables));
  });

  it('reads zero as a polynomial without terms', () => {
    expect(toLaurentPolynomial(node('x-x'), ['x'])?.size).toBe(0);
  });

  it.each([
    '\\frac{1}{x+1}',
    '\\left(x+1\\right)^{-1}',
    'x^{0.5}',
    '2^{x}',
    '\\frac{1}{0}',
    '\\frac{1}{x-x}',
  ])('%s is not one', (latex) => {
    const n = node(latex);
    expect(toLaurentPolynomial(n, getVariables(n))).toBeUndefined();
  });
});

describe('scaledKey', () => {
  const keyOf = (latex: string) => {
    const n = node(latex);
    const variables = getVariables(n);
    return scaledKey(toLaurentPolynomial(n, variables) as Polynomial, variables);
  };

  it('keys a sum by the sum that a number divides', () => {
    const [sum, doubled, negated] = ['x+1', '2x+2', '-x-1'].map(keyOf);
    expect(doubled?.key).toBe(sum?.key);
    expect(negated?.key).toBe(sum?.key);
    expect([sum?.scale, doubled?.scale, negated?.scale]).toEqual([
      [1, 1],
      [2, 1],
      [-1, 1],
    ]);
    expect(keyOf('x-1')?.key).not.toBe(sum?.key);
  });

  it('gives the same key whatever the order of the variables', () => {
    const first = toLaurentPolynomial(node('x+2y'), ['x', 'y']) as Polynomial;
    const second = toLaurentPolynomial(node('x+2y'), ['y', 'x']) as Polynomial;
    expect(scaledKey(first, ['x', 'y'])).toEqual(scaledKey(second, ['y', 'x']));
  });
});

describe('rationalValue', () => {
  it.each([
    ['\\frac{1}{2}', [1, 2]],
    ['0.5', [1, 2]],
    ['-0.5', [-1, 2]],
    ['2^{3}', [8, 1]],
  ])('%s is %j', (latex, value) => {
    expect(rationalValue(node(latex))).toEqual(value);
  });

  it.each(['x', '2^{x}', '\\sqrt{2}'])('%s has none', (latex) => {
    expect(rationalValue(node(latex))).toBeUndefined();
  });
});
