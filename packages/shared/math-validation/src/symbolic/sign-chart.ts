import { mathjs } from '../mathjs.js';

const m: any = mathjs;

// a fraction of fraction.js, as mathjs gives it
type Exact = { s: number; n: number; d: number };

/**
 * One inequality of a relation in one variable: its left side less its right side, as rationalize
 * reads it, a numerator over a denominator, each by its coefficients, lowest power first, and its sign.
 */
export type Inequality = {
  numerator: unknown[];
  denominator?: unknown[];
  sign: 'larger' | 'largerEq' | 'smaller' | 'smallerEq';
};

const exact = (coefficients: unknown[]): Exact[] => {
  const p = coefficients.map((c) => m.fraction(c));
  while (p.length > 1 && m.equal(p[p.length - 1], 0)) {
    p.pop();
  }
  return p;
};

// the value of a polynomial at t, exactly
const valueAt = (p: Exact[], t: Exact): Exact =>
  p.reduceRight((acc: Exact, c: Exact) => m.add(m.multiply(acc, t), c), m.fraction(0));

// the square root of a fraction when it is one, as 9/4 has 3/2
const rationalSquareRoot = (f: Exact): Exact | undefined => {
  const [n, d] = [Math.round(Math.sqrt(f.n)), Math.round(Math.sqrt(f.d))];
  return f.s >= 0 && n * n === f.n && d * d === f.d ? m.fraction(n, d) : undefined;
};

// the real zeros of a polynomial of degree 2 or less when they are fractions; undefined when one isn't,
// as for x^2 - 2, or for a higher degree
const rationalZeros = (p: Exact[]): Exact[] | undefined => {
  if (p.length === 1) {
    return [];
  }

  if (p.length === 2) {
    return [m.divide(m.unaryMinus(p[0]), p[1])];
  }

  if (p.length === 3) {
    const [c, b, a] = p;
    const discriminant = m.subtract(m.multiply(b, b), m.multiply(4, m.multiply(a, c)));

    if (m.smaller(discriminant, 0)) {
      return [];
    }

    const root = rationalSquareRoot(discriminant);
    return root
      ? [-1, 1].map((sign) =>
          m.divide(m.add(m.unaryMinus(b), m.multiply(sign, root)), m.multiply(2, a))
        )
      : undefined;
  }

  return undefined;
};

// whether an inequality holds at t: where its denominator is zero it is not defined, and it doesn't
const holds = (
  {
    numerator,
    denominator,
    sign,
  }: { numerator: Exact[]; denominator: Exact[]; sign: Inequality['sign'] },
  t: Exact
) => {
  const below = valueAt(denominator, t);

  if (m.equal(below, 0)) {
    return false;
  }

  // the sign of numerator / denominator is the sign of their product; not mathjs' sign, which is 1
  // for a fraction 0, as fraction.js keeps 0 with a positive sign
  const product = m.multiply(valueAt(numerator, t), below);
  const s = m.isZero(product) ? 0 : m.isPositive(product) ? 1 : -1;

  switch (sign) {
    case 'larger':
      return s > 0;
    case 'largerEq':
      return s >= 0;
    case 'smaller':
      return s < 0;
    default:
      return s <= 0;
  }
};

/**
 * Whether two relations in one variable, each one inequality or a chain of them, have the same
 * solutions, read from a sign chart: each holds or doesn't the same way between two zeros of its
 * numerators and denominators, so the zeros, a point between each two and one past each end decide.
 * 1/x > 0 is x > 0, and 1 < 1/x < 2 is 1/2 < x < 1. undefined when a numerator or a denominator has a
 * degree above 2, or a zero that is no fraction, as x^2 - 2 has.
 */
export const haveSameSolutions = (
  first: Inequality[],
  second: Inequality[]
): boolean | undefined => {
  const read = (relation: Inequality[]) =>
    relation.map(({ numerator, denominator, sign }) => ({
      numerator: exact(numerator),
      denominator: exact(denominator ?? [1]),
      sign,
    }));
  const [a, b] = [first, second].map(read);
  const zeros: Exact[] = [];

  for (const { numerator, denominator } of [...a, ...b]) {
    for (const p of [numerator, denominator]) {
      const found = rationalZeros(p);

      if (!found) {
        return undefined;
      }

      zeros.push(...found);
    }
  }

  const sorted = zeros
    .sort((s, t) => m.compare(s, t))
    .filter((t, i, all) => i === 0 || !m.equal(t, all[i - 1]));
  const points =
    sorted.length === 0
      ? [m.fraction(0)]
      : [
          m.subtract(sorted[0], 1),
          ...sorted.flatMap((t, i) => (i === 0 ? [t] : [m.divide(m.add(sorted[i - 1], t), 2), t])),
          m.add(sorted[sorted.length - 1], 1),
        ];

  return points.every(
    (t) =>
      a.every((inequality) => holds(inequality, t)) ===
      b.every((inequality) => holds(inequality, t))
  );
};
