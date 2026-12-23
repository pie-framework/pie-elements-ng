import { mathjs, numeric, numericText } from '../mathjs.js';
import type { MathNode } from 'mathjs';
import { simplify as customSimplify } from './simplify.js';

const m: any = mathjs;

// separates a variable from a fraction, for equations that rationalize rejects as they are
const COEFFICIENT_RULES = Object.freeze([
  { l: '-((n1)*(n2))', r: '(n1)*(n2)' },
  { l: '(n1-n2)/n3', r: 'n1/n3-n2/n3' },
  { l: '(n1+n2)/n3', r: 'n1/n3+n2/n3' },
  { l: '(n1-n2)*n3/n4', r: '(n1*n3)/n4-(n2*n3)/n4' },
  { l: '(n1+n2)*n3/n4', r: '(n1*n3)/n4+(n2*n3)/n4' },
]);

// inequalities keep a leading minus, since dropping it would reverse their sign
const EQUATION_COEFFICIENT_RULES = Object.freeze([...COEFFICIENT_RULES, { l: '-(n)', r: 'n' }]);

const customRound = (number: number) => Math.round(number * 10000000000000) / 10000000000000;

// expressions can be compared if we have at least one symbol node and has no function node or array; do not treat math series as equations
export const expressionsCanBeCompared = (
  firstEquation: MathNode,
  secondEquation: MathNode
): boolean => {
  let noFunctionOrArray: boolean = true;
  let firstSymbolNode: boolean = false;
  let symbolNode: boolean = false;
  let seriesNode: boolean = false;

  firstEquation.traverse((node) => {
    if (node.isSymbolNode) {
      firstSymbolNode = true;
      seriesNode = seriesNode || node.name!.includes('[');
    }
    noFunctionOrArray = noFunctionOrArray || !!node.isFunctionNode || !!node.isArrayNode;
  });

  secondEquation.traverse((node) => {
    if (node.isFunctionNode || node.isArrayNode) {
      noFunctionOrArray = false;
    }

    if (node.isSymbolNode && firstSymbolNode) symbolNode = true;
  });

  return noFunctionOrArray && symbolNode && !seriesNode;
};

export const hasSymbolicExponent = (node: MathNode): boolean => {
  let found = false;

  node.traverse((n) => {
    if (
      n.isOperatorNode &&
      n.op === '^' &&
      !n.args![1]?.isConstantNode // Exponent is symbolic or compound
    ) {
      found = true;
    }
  });

  return found;
};

// deterministic pseudo-random generator (mulberry32), so numeric checks give the same result on every run
const seededRandom = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// sample points where every variable gets its own non-integer value between 0.5 and 4.5 in size,
// so that expressions like x^2 and y^2 can be told apart; the sign is random too,
// so that expressions like |x| and x, or sqrt(x^6) and x^3, can be told apart
export const getSamplePoints = (variables: string[], count: number = 12) => {
  const random = seededRandom(443);

  return Array.from({ length: count }, () =>
    variables.reduce(
      (acc, v) => {
        const size = 0.5 + 4 * random();
        acc[v] = random() < 0.5 ? -size : size;
        return acc;
      },
      {} as Record<string, number>
    )
  );
};

// evaluate an expression at each sample point; NaN where it can't be evaluated to a real number
const evaluateAtPoints = (expr: MathNode, points: Record<string, number>[]) => {
  let compiled: any;

  try {
    compiled = numeric.compile(numericText(expr));
  } catch {
    return points.map(() => NaN);
  }

  return points.map((scope) => {
    try {
      const result = compiled.evaluate({ ...scope });
      return typeof result === 'number' ? result : NaN;
    } catch {
      return NaN;
    }
  });
};

// whether two expressions are real numbers at the same sample points: \sqrt{x}^2 is not where x is
// negative, and x is
export const haveSameDomain = (exprA: MathNode, exprB: MathNode, variables: string[]): boolean => {
  const points = getSamplePoints(variables);
  const valuesB = evaluateAtPoints(exprB, points);
  return evaluateAtPoints(exprA, points).every(
    (a, i) => Number.isFinite(a) === Number.isFinite(valuesB[i])
  );
};

const areClose = (a: number, b: number, tolerance: number) =>
  Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(a), Math.abs(b));

// how close values at sample points must be to be the same, as haveProportionalValues compares ratios
const SAMPLE_TOLERANCE = 1e-9;

/**
 * The one value an expression has at each sample point where it is a real number, as x + 5 - x has 5,
 * or undefined when it has more than one, or none. Two such expressions have proportional values,
 * which can't tell an equation without solutions from another one.
 */
export const sampledConstant = (expr: MathNode, variables: string[]): number | undefined => {
  const values = evaluateAtPoints(expr, getSamplePoints(variables)).filter(Number.isFinite);

  return values.length > 0 && values.every((value) => areClose(value, values[0], SAMPLE_TOLERANCE))
    ? values[0]
    : undefined;
};

// points where either side can't be evaluated to a real number (e.g. sqrt of a negative number) are skipped;
// with sameDomain, a point where only one side is a real number counts as a difference instead
export const areNumericallyEquivalent = (
  exprA: MathNode,
  exprB: MathNode,
  variables: string[],
  tolerance: number = 1e-10,
  { sameDomain = false }: { sameDomain?: boolean } = {}
): boolean => {
  const points = getSamplePoints(variables);
  const valuesA = evaluateAtPoints(exprA, points);
  const valuesB = evaluateAtPoints(exprB, points);

  if (sameDomain && valuesA.some((a, i) => Number.isFinite(a) !== Number.isFinite(valuesB[i]))) {
    return false;
  }

  const compared = valuesA.filter((a, i) => Number.isFinite(a) && Number.isFinite(valuesB[i]));

  return (
    compared.length >= 3 &&
    valuesA.every(
      (a, i) =>
        !Number.isFinite(a) || !Number.isFinite(valuesB[i]) || areClose(a, valuesB[i], tolerance)
    )
  );
};

// exponent combinations for a factor such as x, 1/y or x*y^2, used when both sides of an equation were multiplied by variables
const getVariableFactors = (variables: string[], maxPower: number) =>
  variables.reduce(
    (factors, v) =>
      factors.reduce(
        (acc, factor) =>
          acc.concat(
            Array.from({ length: 2 * maxPower + 1 }, (_, i) => ({
              ...factor,
              [v]: i - maxPower,
            }))
          ),
        [] as Record<string, number>[]
      ),
    [{}] as Record<string, number>[]
  );

export const haveProportionalValues = (
  firstExpression: MathNode,
  secondExpression: MathNode,
  variables: string[],
  {
    allowVariableFactor = false,
    positiveOnly = false,
  }: { allowVariableFactor?: boolean; positiveOnly?: boolean } = {}
): boolean => {
  const tolerance = SAMPLE_TOLERANCE;
  const points = getSamplePoints(variables);
  const firstValues = evaluateAtPoints(firstExpression, points);
  const secondValues = evaluateAtPoints(secondExpression, points);

  const ratios: { point: Record<string, number>; ratio: number }[] = [];

  for (let i = 0; i < points.length; i++) {
    const f = firstValues[i];
    const g = secondValues[i];

    if (!Number.isFinite(f) || !Number.isFinite(g)) {
      continue;
    }

    const fIsZero = Math.abs(f) < tolerance;
    const gIsZero = Math.abs(g) < tolerance;

    // the point lies on both curves
    if (fIsZero && gIsZero) {
      continue;
    }

    // the point lies on only one of the curves
    if (fIsZero || gIsZero) {
      return false;
    }

    ratios.push({ point: points[i], ratio: f / g });
  }

  // not enough points to decide
  if (ratios.length < 3) {
    return false;
  }

  // for inequalities only even powers are allowed, since an odd power of a variable can be negative and reverse the sign
  const factors = allowVariableFactor
    ? getVariableFactors(variables, 2).filter(
        (factor) => !positiveOnly || Object.values(factor).every((power) => power % 2 === 0)
      )
    : [{} as Record<string, number>];

  return factors.some((factor) => {
    const scaled = ratios.map(({ point, ratio }) =>
      Object.keys(factor).reduce((acc, v) => acc / point[v] ** factor[v], ratio)
    );

    return (
      (!positiveOnly || scaled[0] > 0) && scaled.every((r) => areClose(r, scaled[0], tolerance))
    );
  });
};

// the numerator N of F written as a single fraction N/D, or undefined when F has no variable denominator;
// F = 0 exactly where N = 0, so this undoes both sides being multiplied by an expression such as x-2
// rationalize expands powers, which gets very slow for high powers or long expressions, so those are left as they are
const MAX_NUMERATOR_POWER = 4;
const MAX_NUMERATOR_NODES = 60;

const isTooLargeToRationalize = (expr: MathNode) => {
  let nodes = 0;
  let tooLarge = false;

  expr.traverse((n: any) => {
    nodes++;
    tooLarge =
      tooLarge ||
      (n.isOperatorNode &&
        n.op === '^' &&
        n.args[1]?.isConstantNode &&
        Math.abs(Number(n.args[1].value)) > MAX_NUMERATOR_POWER);
  });

  return tooLarge || nodes > MAX_NUMERATOR_NODES;
};

const getNumerator = (expr: MathNode): MathNode | undefined => {
  if (isTooLargeToRationalize(expr)) {
    return undefined;
  }

  try {
    // @types/mathjs leaves out the numerator and denominator of the detailed result
    const { numerator, denominator } = numeric.rationalize(
      numericText(expr),
      {},
      true
    ) as unknown as {
      numerator: MathNode;
      denominator: MathNode | null;
    };

    return denominator ? numerator : undefined;
  } catch {
    return undefined;
  }
};

// two equations F = 0 and G = 0 describe the same solutions when F is a nonzero constant multiple of G;
// with allowVariableFactor, F may also be G multiplied by a power of each variable (e.g. both sides multiplied by x)
// set positiveOnly for inequalities, where multiplying by a negative number reverses the sign
export const areEquationsNumericallyEquivalent = (
  firstExpression: MathNode,
  secondExpression: MathNode,
  variables: string[],
  options: { allowVariableFactor?: boolean; positiveOnly?: boolean } = {}
): boolean => {
  if (haveProportionalValues(firstExpression, secondExpression, variables, options)) {
    return true;
  }

  // multiplying both sides of an inequality by an expression may reverse the sign, so only equations compare numerators
  if (options.positiveOnly) {
    return false;
  }

  const firstNumerator = getNumerator(firstExpression);
  const secondNumerator = getNumerator(secondExpression);

  return (
    (firstNumerator !== undefined || secondNumerator !== undefined) &&
    haveProportionalValues(
      firstNumerator || firstExpression,
      secondNumerator || secondExpression,
      variables,
      options
    )
  );
};

// move the terms of the equations to the left hand side
export const transformEqualityInExpression = (equality: MathNode) =>
  // remove added/subtracted numbers/variables from both sides of the equation
  customSimplify(new m.OperatorNode('-', 'subtract', equality.args));

// check if equation is valid and find out the number of variables and their name
export const getVariables = (equation: MathNode) => {
  let variableNames: string[] = [];

  equation.traverse((node) => {
    if (node.isSymbolNode && node.name!.length === 1 && !variableNames.includes(node.name!)) {
      variableNames.push(node.name!);
    }
  });

  return variableNames.sort();
};

// rationalize's reading of an expression in one variable or, when it can't read it, of the expression
// simplified to separate the variable, as when the variable is isolated in a fraction; `first` tells
// which. undefined when neither can be read.
type Reading = { coefficients: number[]; denominator?: MathNode | null };

const rationalized = (
  equation: MathNode,
  isInequality: boolean
): { reading: Reading; first: boolean } | undefined => {
  try {
    return { reading: m.rationalize(equation, {}, true), first: true };
  } catch {
    try {
      const separated = m.simplify(
        equation,
        isInequality ? [...COEFFICIENT_RULES] : [...EQUATION_COEFFICIENT_RULES]
      );
      return { reading: m.rationalize(separated, {}, true), first: false };
    } catch {
      return undefined;
    }
  }
};

/**
 * An expression in one variable as rationalize reads it: the coefficients of its numerator, lowest power
 * first, as getCoefficients gives them; those of its denominator when the variable is in one, as
 * [-1, 1] for (x+3)/(x-1); and `exact` when rationalize read the expression as it is, not separated by
 * the rules that can drop a sign.
 */
export const getRationalReading = (
  equation: MathNode,
  isInequality: boolean
): { coefficients: number[]; denominator?: number[]; exact: boolean } => {
  // coefficients will be determined if equation has only one variable
  const read = rationalized(equation, isInequality);

  if (!read) {
    return { coefficients: [1, 0], exact: false };
  }

  const { coefficients, denominator } = read.reading;
  let denominatorCoefficients: number[] | undefined;

  try {
    const below = denominator ? m.rationalize(denominator, {}, true).coefficients : undefined;
    denominatorCoefficients = below && below.length > 1 ? below : undefined;
  } catch {
    denominatorCoefficients = undefined;
  }

  if (!read.first) {
    return { coefficients, denominator: denominatorCoefficients, exact: false };
  }

  const allNegatives = coefficients.every((coefficient: number) => coefficient < 0);

  return {
    // -x - 3 = 0 is x + 3 = 0, but -x - 3 > 0 is not x + 3 > 0: an inequality keeps its signs
    coefficients:
      allNegatives && !isInequality
        ? coefficients.map((coefficient: number) => Math.abs(coefficient))
        : coefficients,
    denominator: denominatorCoefficients,
    exact: true,
  };
};

export const getCoefficients = (equation: MathNode, isInequality: boolean) =>
  getRationalReading(equation, isInequality).coefficients;

/** Whether x = 0, for the expression's one variable x, makes it 0: x^2 - 3x is, x - 3 and x^2/x aren't. */
export const isZeroAtZero = (expr: MathNode, variable: string): boolean => {
  const [value] = evaluateAtPoints(expr, [{ [variable]: 0 }]);
  return Number.isFinite(value) && Math.abs(value) < 1e-12;
};

/** The value of an expression at a point, NaN where it is not a real number. */
export const valueAt = (expr: MathNode, point: Record<string, number>): number =>
  evaluateAtPoints(expr, [point])[0];

// quadratic equation solver for a second-order polynomial equation such as ax^2 + bx + c = 0 for x, where a is not zero
// quadratic formula
export const solveQuadraticEquation = (coefficients: number[]) => {
  const [c, b, a] = coefficients;
  const discriminant = b * b - 4 * a * c;

  let addDiscriminant: any;
  let subtractDiscriminant: any;

  try {
    addDiscriminant = m.compile(m.fraction(-b + m.sqrt(discriminant)) / (2 * a));
  } catch {
    addDiscriminant = m.compile('(-b+sqrt(discriminant))/(2*a)');
  }

  try {
    subtractDiscriminant = m.compile(m.fraction(-b - m.sqrt(discriminant)) / (2 * a));
  } catch {
    subtractDiscriminant = m.compile('(-b-sqrt(discriminant))/(2*a)');
  }

  let firstRoot = addDiscriminant.evaluate({
    discriminant: discriminant,
    a: a,
    b: b,
  });

  let secondRoot = subtractDiscriminant.evaluate({
    discriminant: discriminant,
    a: a,
    b: b,
  });

  // roots are real numbers
  if (!firstRoot.im) {
    firstRoot = customRound(firstRoot);
    secondRoot = customRound(secondRoot);
    return [
      { re: firstRoot, im: 0 },
      { re: secondRoot, im: 0 },
    ];
  }

  return [
    {
      re: customRound(firstRoot.re),
      im: customRound(firstRoot.im),
    },
    {
      re: customRound(secondRoot.re),
      im: customRound(secondRoot.im),
    },
  ];
};

// solve x
export const solveLinearEquation = (coefficients: number[]) => {
  let result: number | undefined;

  if (!coefficients) {
    return undefined;
  }

  if (coefficients.length === 3 && coefficients[0] === 0) {
    coefficients = coefficients.splice(1, 2);
  }

  if (coefficients.length === 2) {
    if (coefficients[0] === 0 && coefficients[1] === 0) {
      return Infinity;
    }

    if (coefficients[0] === 0) {
      return 0;
    }

    // equation with no solution : if coefficient for x is 0 => division by zero => result == -Infinity
    result = customRound(m.divide(coefficients[0], -1 * coefficients[1]));
  }

  return result;
};

// element-wise equality, for variable names and coefficient lists
export const haveSameElements = <T>(first: T[], second: T[]) =>
  Array.isArray(first) &&
  Array.isArray(second) &&
  first.length === second.length &&
  first.every((value, index) => value === second[index]);
