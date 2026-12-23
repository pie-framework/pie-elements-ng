import type { MathNode } from 'mathjs';
import { spendWork, WorkBudgetExceeded } from './work-budget.js';

// Exact arithmetic on polynomials with rational coefficients, to decide whether two denominators are
// zero at the same points: no sample point lands on one. Every number stays a safe integer. A factor
// past the size limits is not a polynomial here, and a result that would not fit or a comparison past
// its budget leaves the question undecided, so the caller keeps its conservative answer (PIE-1540).

// a factor with a higher degree or more terms than this is not multiplied out, unless the caller asks
// for a higher degree
const MAX_DEGREE = 24;
const MAX_TERMS = 100;
// the term operations one conversion may take, which keeps it to milliseconds whatever it is given
const MAX_STEPS = 100000;

// A term operation on the exponents of `width` variables, in the units of work-budget.ts: it takes
// about 0.02 µs for each variable, and a unit 0.4 to 1.3 µs. Each operation is also taken from the
// budget of the comparison, which bounds the work of all its conversions together: one answer can need
// many, one for each fraction, power or root in it.
const stepCost = (width: number) => 1 + Math.floor(width / 16);

// a numerator and a denominator, which is positive
export type Rational = [number, number];
type Term = { exponents: number[]; coefficient: Rational };
// keyed by the exponents of the variables, in the order of the variable list
export type Polynomial = Map<string, Term>;
type Budget = { steps: number; width: number };
// the budget of a conversion, the highest degree it multiplies out, and whether a variable may have a
// negative exponent
type Limits = Budget & { maxDegree: number; inverses: boolean };

class Undecided extends Error {}

const spend = (budget: Budget, steps: number) => {
  budget.steps -= steps;
  if (budget.steps < 0) {
    throw new Undecided();
  }
  spendWork(steps * stepCost(budget.width));
};

const safe = (n: number): number => {
  if (!Number.isSafeInteger(n)) {
    throw new Undecided();
  }
  return n;
};

const gcd = (a: number, b: number): number => {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const r = x % y;
    x = y;
    y = r;
  }
  return x;
};

const rational = (numerator: number, denominator: number): Rational => {
  if (denominator === 0) {
    throw new Undecided();
  }
  const divisor = gcd(numerator, denominator) * (denominator < 0 ? -1 : 1);
  return [safe(numerator / divisor), safe(denominator / divisor)];
};

const sum = ([a, b]: Rational, [c, d]: Rational): Rational => {
  const g = gcd(b, d);
  return rational(safe(safe(a * (d / g)) + safe(c * (b / g))), safe(b * (d / g)));
};

const product = ([a, b]: Rational, [c, d]: Rational): Rational => {
  const g = gcd(a, d) || 1;
  const h = gcd(c, b) || 1;
  return rational(safe((a / g) * (c / h)), safe((b / h) * (d / g)));
};

const reciprocal = ([a, b]: Rational): Rational => rational(b, a);

// a number as the decimal it is written as: the Fraction for 0.1 holds the nearest binary value, whose
// denominator is not a safe integer, but 0.1 prints as 0.1. Once simplified, a decimal is a quotient of
// integers that hold that binary value, read exactly when they fit.
const decimal = (value: number): Rational => {
  if (Number.isSafeInteger(value)) {
    return [value, 1];
  }

  const match = /^(-?)(\d+)(?:\.(\d+))?(?:e([+-]\d+))?$/.exec(String(value));

  if (!match) {
    throw new Undecided();
  }

  const [, sign, whole, fraction = '', exponent = '0'] = match;
  const digits = safe(Number(`${sign}${whole}${fraction}`));
  const scale = fraction.length - Number(exponent);

  return scale > 0
    ? rational(digits, safe(Number(`1e${scale}`)))
    : [safe(digits * Number(`1e${-scale}`)), 1];
};

// the value of a ConstantNode: a number, or the Fraction that the Fraction config of mathjs makes
const rationalOf = (value: unknown): Rational => {
  if (typeof value === 'number') {
    return decimal(value);
  }

  if (value !== null && typeof value === 'object' && 's' in value && 'n' in value && 'd' in value) {
    const { s, n, d } = value as { s: number; n: number; d: number };
    // A denominator that is a power of two holds the binary value of a decimal, as
    // 8285044862878367/2^26 does for 123456789.00001, which is then not 123456789 + 0.00001: that
    // value is read as the decimal it prints as, as one past the safe integers is.
    const binary = d > 1 && Number.isInteger(Math.log2(d));
    return Number.isSafeInteger(n) && Number.isSafeInteger(d) && !binary
      ? rational(s * n, d)
      : decimal((s * n) / d);
  }

  throw new Undecided();
};

const keyOf = (exponents: number[]) => exponents.join(',');

const addTerm = (p: Polynomial, exponents: number[], coefficient: Rational) => {
  const key = keyOf(exponents);
  const existing = p.get(key);
  const total = existing ? sum(existing.coefficient, coefficient) : coefficient;

  if (total[0] === 0) {
    p.delete(key);
  } else {
    p.set(key, { exponents, coefficient: total });
  }
};

const constant = (value: Rational, size: number): Polynomial => {
  const p: Polynomial = new Map();
  addTerm(
    p,
    Array.from({ length: size }, () => 0),
    value
  );
  return p;
};

const plus = (p: Polynomial, q: Polynomial, budget: Budget): Polynomial => {
  const result: Polynomial = new Map(p);
  spend(budget, q.size);
  q.forEach(({ exponents, coefficient }) => {
    addTerm(result, exponents, coefficient);
  });
  return result;
};

const negated = (p: Polynomial): Polynomial => {
  const result: Polynomial = new Map();
  p.forEach(({ exponents, coefficient: [a, b] }) => {
    result.set(keyOf(exponents), { exponents, coefficient: [-a, b] });
  });
  return result;
};

const times = (p: Polynomial, q: Polynomial, budget: Budget): Polynomial => {
  const result: Polynomial = new Map();
  spend(budget, p.size * q.size);
  p.forEach((s) => {
    q.forEach((t) => {
      addTerm(
        result,
        s.exponents.map((e, i) => e + t.exponents[i]),
        product(s.coefficient, t.coefficient)
      );
    });
  });
  return result;
};

const degree = (p: Polynomial): number => {
  let result = 0;
  p.forEach(({ exponents }) => {
    result = Math.max(
      result,
      exponents.reduce((total, e) => total + e, 0)
    );
  });
  return result;
};

// the value of a polynomial without variables; undefined when it has some. Not read from the degree,
// which is 0 for 1/x as for a number.
const constantValue = (p: Polynomial): Rational | undefined => {
  if (p.size === 0) {
    return [0, 1];
  }

  if ([...p.values()].some(({ exponents }) => exponents.some((e) => e !== 0))) {
    return undefined;
  }

  let value: Rational = [0, 1];
  p.forEach(({ coefficient }) => {
    value = coefficient;
  });
  return value;
};

const power = (p: Polynomial, n: number, size: number, budget: Budget): Polynomial => {
  let result = constant([1, 1], size);
  let base = p;
  let k = n;

  // each product past the limit of terms stops it, as the power would be past it too: a sum of 27 terms
  // squared has 378, and its square would take 142884 term operations
  const bound = (q: Polynomial) => {
    if (q.size > MAX_TERMS) {
      throw new Undecided();
    }
    return q;
  };

  while (k > 0) {
    if (k % 2 === 1) {
      result = bound(times(result, base, budget));
    }
    k = Math.floor(k / 2);
    if (k > 0) {
      base = bound(times(base, base, budget));
    }
  }

  return result;
};

// 1 over a single term, as 1/(2x) is x^-1 / 2
const inverse = (p: Polynomial): Polynomial => {
  const result: Polynomial = new Map();
  p.forEach(({ exponents, coefficient }) => {
    addTerm(
      result,
      exponents.map((e) => (e === 0 ? 0 : -e)),
      reciprocal(coefficient)
    );
  });
  return result;
};

const bounded = (p: Polynomial, maxDegree: number): Polynomial => {
  if (p.size > MAX_TERMS || degree(p) > maxDegree) {
    throw new Undecided();
  }
  return p;
};

const convert = (node: MathNode, variables: string[], budget: Limits): Polynomial => {
  const size = variables.length;
  const of = (n: MathNode) => convert(n, variables, budget);
  const fits = (p: Polynomial) => bounded(p, budget.maxDegree);

  if (node.isParenthesisNode && node.content) {
    return of(node.content);
  }

  if (node.isConstantNode) {
    return constant(rationalOf(node.value), size);
  }

  if (node.isSymbolNode) {
    const index = variables.indexOf(node.name as string);

    if (index < 0) {
      throw new Undecided();
    }

    const p: Polynomial = new Map();
    addTerm(
      p,
      variables.map((_, i) => (i === index ? 1 : 0)),
      [1, 1]
    );
    return p;
  }

  if (!node.isOperatorNode || !node.args || node.args.length === 0) {
    throw new Undecided();
  }

  const [first, second] = node.args;

  switch (node.fn) {
    case 'add':
      return node.args.map(of).reduce((p, q) => fits(plus(p, q, budget)));
    case 'subtract':
      return fits(plus(of(first), negated(of(second)), budget));
    case 'unaryMinus':
      return negated(of(first));
    case 'unaryPlus':
      return of(first);
    case 'multiply':
      return node.args.map(of).reduce((p, q) => fits(times(p, q, budget)));
    case 'divide': {
      const divisor = of(second);
      const value = constantValue(divisor);

      // with negative exponents, a single term divides too, as in 2/x
      if (!value && budget.inverses && divisor.size === 1) {
        return fits(times(of(first), inverse(divisor), budget));
      }

      // only a constant denominator keeps a polynomial; [0, 1] stands for anything else
      const [numerator, denominator] = value || [0, 1];

      if (numerator === 0) {
        throw new Undecided();
      }

      return times(of(first), constant(rational(denominator, numerator), size), budget);
    }
    case 'pow': {
      // only a constant integer exponent keeps a polynomial; [0, 0] stands for anything else
      const [n, denominator] = constantValue(of(second)) || [0, 0];

      if (denominator !== 1) {
        throw new Undecided();
      }

      const base = of(first);

      // a constant may have a negative exponent, as 2^{-1} does
      if (n < 0 && constantValue(base)) {
        const raised = constantValue(power(base, -n, size, budget));
        return constant(reciprocal(raised as Rational), size);
      }

      // and with negative exponents, a single term, as x^{-2} does
      if (n < 0 && budget.inverses && base.size === 1) {
        return fits(power(inverse(base), -n, size, budget));
      }

      if (n < 0 || degree(base) * n > budget.maxDegree) {
        throw new Undecided();
      }

      return fits(power(base, n, size, budget));
    }
    default:
      throw new Undecided();
  }
};

const converted = (
  node: MathNode,
  variables: string[],
  limits: { maxDegree: number; inverses: boolean }
): Polynomial | undefined => {
  try {
    return bounded(
      convert(node, variables, { steps: MAX_STEPS, width: variables.length, ...limits }),
      limits.maxDegree
    );
  } catch (error) {
    // the comparison is out of work, which is not a conversion that failed
    if (error instanceof WorkBudgetExceeded) {
      throw error;
    }
    return undefined;
  }
};

/**
 * A factor as a polynomial in the given variables, or undefined when it is not one (a function, a
 * variable under a fraction bar or in an exponent, a root), is zero or is too large to multiply out.
 *
 * `maxDegree` is the highest degree multiplied out, MAX_DEGREE unless given: the work stays bounded
 * by the number of terms and steps whatever it is.
 */
export const toPolynomial = (
  node: MathNode,
  variables: string[],
  { maxDegree = MAX_DEGREE }: { maxDegree?: number } = {}
): Polynomial | undefined => {
  const p = converted(node, variables, { maxDegree, inverses: false });
  return p && p.size > 0 ? p : undefined;
};

/**
 * A factor as a Laurent polynomial, in which a variable may have a negative exponent: a single term
 * may divide, as in 2/x, and have a negative power, as in x^{-2}. Zero is a polynomial without terms.
 * undefined when it is no such polynomial, as a sum in a denominator is not, or is past the limits of
 * toPolynomial other than the degree. Only `multipleOf` and `scaledKey` take one: the other functions
 * here read exponents that are not negative.
 */
export const toLaurentPolynomial = (node: MathNode, variables: string[]): Polynomial | undefined =>
  converted(node, variables, { maxDegree: Number.MAX_SAFE_INTEGER, inverses: true });

/** The exact value of an expression without variables, such as an exponent; undefined for any other. */
export const rationalValue = (node: MathNode): Rational | undefined => {
  const p = converted(node, [], { maxDegree: MAX_DEGREE, inverses: false });
  return p && constantValue(p);
};

const compareExponents = (a: number[], b: number[]): number => {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return a[i] - b[i];
    }
  }
  return 0;
};

// the largest term in lexicographic order
const leadingTerm = (p: Polynomial): Term => {
  let lead: Term | undefined;

  for (const term of p.values()) {
    if (!lead || compareExponents(term.exponents, lead.exponents) > 0) {
      lead = term;
    }
  }

  if (!lead) {
    throw new Undecided();
  }

  return lead;
};

// what is left of p after taking away multiples of g: empty exactly when g divides p. A single
// polynomial is a Groebner basis of the multiples of it, so the result does not depend on the steps
// taken, and the remainder of a product is the remainder of the product of the remainders.
const remainder = (p: Polynomial, g: Polynomial, budget: Budget): Polynomial => {
  const lead = leadingTerm(g);
  const rest: Polynomial = new Map(p);
  const result: Polynomial = new Map();

  while (rest.size > 0) {
    spend(budget, rest.size + g.size);
    const top = leadingTerm(rest);
    const shift = top.exponents.map((e, i) => e - lead.exponents[i]);

    if (shift.some((e) => e < 0)) {
      rest.delete(keyOf(top.exponents));
      result.set(keyOf(top.exponents), top);
    } else {
      const factor = product(top.coefficient, reciprocal(lead.coefficient));
      g.forEach(({ exponents, coefficient: [a, b] }) => {
        addTerm(
          rest,
          exponents.map((e, i) => e + shift[i]),
          product([-a, b], factor)
        );
      });
    }
  }

  return result;
};

// whether g is zero wherever the product of `others` is zero: g then divides a power of that product
// (Hilbert's Nullstellensatz), and no power above g's degree is needed, since each factor of g appears
// in g at most that many times
const zerosLieIn = (g: Polynomial, others: Polynomial[], size: number, budget: Budget): boolean => {
  const n = degree(g);

  if (n === 0) {
    return true;
  }

  const remainders = others.map((other) => remainder(other, g, budget));

  // g divides one of them, so it is zero only where that one is
  if (remainders.some((r) => r.size === 0)) {
    return true;
  }

  const base = remainders.reduce(
    (acc, r) => remainder(times(acc, r, budget), g, budget),
    remainder(constant([1, 1], size), g, budget)
  );
  let raised = base;

  for (let k = 1; raised.size > 0; k++) {
    if (k >= n) {
      return false;
    }
    raised = remainder(times(raised, base, budget), g, budget);
  }

  return true;
};

/**
 * Whether two products of polynomials are zero at the same points, complex ones included: each factor
 * of one is zero only where the other product is. undefined when exact arithmetic can't decide it
 * cheaply.
 */
export const haveSameZeros = (
  first: Polynomial[],
  second: Polynomial[],
  variables: string[]
): boolean | undefined => {
  const size = variables.length;
  const budget: Budget = { steps: MAX_STEPS, width: size };

  try {
    return (
      first.every((g) => zerosLieIn(g, second, size, budget)) &&
      second.every((g) => zerosLieIn(g, first, size, budget))
    );
  } catch (error) {
    if (error instanceof WorkBudgetExceeded) {
      throw error;
    }
    return undefined;
  }
};

/** A variable of a polynomial that stands for the root of a whole number: `radicand`^(1/`degree`). */
export type Root = { index: number; radicand: number; degree: number };

/**
 * p with each power of a root brought below the degree of the root: a term with \sqrt[k]{t} to the
 * power e is t^q times \sqrt[k]{t} to the power e - qk, q = floor(e/k), so \sqrt{2}\sqrt{2} is 2 and
 * 1/\sqrt{2} is \sqrt{2}/2. undefined past the safe integers.
 */
export const withRootsReduced = (p: Polynomial, roots: Root[]): Polynomial | undefined => {
  if (roots.length === 0) {
    return p;
  }

  try {
    const result: Polynomial = new Map();
    p.forEach(({ exponents, coefficient }) => {
      let value = coefficient;
      const reduced = [...exponents];

      for (const { index, radicand, degree } of roots) {
        const q = Math.floor(reduced[index] / degree);

        if (q !== 0) {
          const power = safe(radicand ** Math.abs(q));
          value = product(value, q > 0 ? [power, 1] : [1, power]);
          reduced[index] -= q * degree;
        }
      }

      addTerm(result, reduced, value);
    });
    return result;
  } catch {
    return undefined;
  }
};

/** Whether two polynomials have the same terms, with the same coefficients. */
export const samePolynomial = (p: Polynomial, q: Polynomial): boolean =>
  p.size === q.size &&
  [...p].every(([key, { coefficient }]) => {
    const term = q.get(key);
    return term?.coefficient[0] === coefficient[0] && term.coefficient[1] === coefficient[1];
  });

/**
 * p as a multiple of q: the number and the power of each variable that q is multiplied by to give p,
 * as in 2x²y = 2x · xy, or undefined when p is no such multiple. The number is given by its sign only.
 */
export type Multiple = { positive: boolean; exponents: number[] };

export const multipleOf = (p: Polynomial, q: Polynomial): Multiple | undefined => {
  if (p.size === 0 || p.size !== q.size) {
    return undefined;
  }

  // the terms of a multiple come in the same order, as the order of exponents doesn't change when the
  // same exponents are added to each term
  const terms = (r: Polynomial) =>
    [...r.values()].sort((s, t) => compareExponents(t.exponents, s.exponents));
  const [ps, qs] = [terms(p), terms(q)];

  // a ratio of two coefficients, as a numerator and a denominator; their products may not be safe
  // integers, so they are taken as big integers
  const ratio = (s: Term, t: Term): [bigint, bigint] => [
    BigInt(s.coefficient[0]) * BigInt(t.coefficient[1]),
    BigInt(s.coefficient[1]) * BigInt(t.coefficient[0]),
  ];
  const exponents = ps[0].exponents.map((e, i) => e - qs[0].exponents[i]);
  const [n, d] = ratio(ps[0], qs[0]);

  const isMultiple = ps.every((s, i) => {
    const [m, e] = ratio(s, qs[i]);
    return s.exponents.every((x, j) => x - qs[i].exponents[j] === exponents[j]) && m * d === n * e;
  });

  return isMultiple ? { positive: n > 0n === d > 0n, exponents } : undefined;
};

/**
 * A polynomial as a number c times one whose leading term has the coefficient 1, with a key that
 * names that one: x+1 and 2x+2 have the same key, and c is 1 and 2. The leading term has the highest
 * degree, so a product of sums such as (x+1)(x+2)…(x+30) keeps c at 1, where the constant terms would
 * multiply past the safe integers. The terms are keyed and ordered by their degree and the names of
 * their variables, so the key doesn't depend on the order of the variable list. undefined for zero,
 * or when a coefficient divided by c is not exact in safe integers.
 */
export const scaledKey = (
  p: Polynomial,
  variables: string[]
): { key: string; scale: Rational } | undefined => {
  const terms = [...p.values()]
    .map(({ exponents, coefficient }) => ({
      degree: exponents.reduce((total, e) => total + e, 0),
      name: exponents
        .flatMap((e, i) => (e === 0 ? [] : [`${variables[i]}^${e}`]))
        .sort()
        .join('*'),
      coefficient,
    }))
    .sort((s, t) => t.degree - s.degree || (s.name < t.name ? -1 : s.name > t.name ? 1 : 0));

  if (terms.length === 0) {
    return undefined;
  }

  const scale = terms[0].coefficient;

  try {
    const key = terms
      .map(
        ({ name, coefficient }) => `${product(coefficient, reciprocal(scale)).join('/')} ${name}`
      )
      .join(' + ');
    return { key, scale };
  } catch {
    return undefined;
  }
};
