import { mathjs, numeric, TRAILING_ZEROS_SCOPE } from '../mathjs.js';
import type { MathNode } from 'mathjs';
import { simplify as customSimplify } from './simplify.js';

const m: any = mathjs;

// separates a variable from a fraction, for equations that rationalize rejects as they are
const COEFFICIENT_RULES = Object.freeze([
  { l: '(n1-n2)/n3', r: 'n1/n3-n2/n3' },
  { l: '(n1+n2)/n3', r: 'n1/n3+n2/n3' },
  { l: '(n1-n2)*n3/n4', r: '(n1*n3)/n4-(n2*n3)/n4' },
  { l: '(n1+n2)*n3/n4', r: '(n1*n3)/n4+(n2*n3)/n4' },
]);

// inequalities keep a leading minus, since dropping it would reverse their sign
const EQUATION_COEFFICIENT_RULES = Object.freeze([
  { l: '-((n1)*(n2))', r: '(n1)*(n2)' },
  ...COEFFICIENT_RULES,
  { l: '-(n)', r: 'n' },
]);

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

// mathjs doesn't read back every name it writes out: text{cm}, x[1/1] (x_1) or f^{-1} would be read as
// something else, or not at all. Before an expression is written out to be read again, each variable
// is renamed to a plain name, and the result is renamed back where it is used later (PIE-1848).
const plainNames = (variables: string[]) =>
  new Map(variables.map((variable, i) => [variable, `_v${i}`]));

const renameVariables = (expr: MathNode, names: Map<string, string>): MathNode =>
  expr.transform((node: any, path: string) =>
    node.isSymbolNode && path !== 'fn' && names.has(node.name)
      ? new m.SymbolNode(names.get(node.name))
      : node
  );

// evaluate an expression at each sample point; NaN where it can't be evaluated to a real number
const evaluateAtPoints = (expr: MathNode, points: Record<string, number>[]) => {
  const names = plainNames(Object.keys(points[0] ?? {}));
  let compiled: any;

  try {
    compiled = numeric.compile(renameVariables(expr, names).toString());
  } catch {
    return points.map(() => NaN);
  }

  return points.map((point) => {
    // hasNoValueAtZero reads an equation as it was written, where 2.0 is still tzn(2, 1)
    const scope = {
      ...TRAILING_ZEROS_SCOPE,
      ...Object.fromEntries(
        Object.entries(point).map(([variable, value]) => [names.get(variable), value])
      ),
    };

    try {
      const result = compiled.evaluate(scope);
      return typeof result === 'number' ? result : NaN;
    } catch {
      return NaN;
    }
  });
};

// whether an expression in one variable has no value where the variable is 0, as x^2/(2x)
export const hasNoValueAtZero = (expr: MathNode) => {
  const variables = getVariables(expr);
  return (
    variables.length === 1 && !Number.isFinite(evaluateAtPoints(expr, [{ [variables[0]]: 0 }])[0])
  );
};

const areClose = (a: number, b: number, tolerance: number) =>
  Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(a), Math.abs(b));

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
  const tolerance = 1e-9;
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

const getNumerator = (expr: MathNode, variables: string[]): MathNode | undefined => {
  if (isTooLargeToRationalize(expr)) {
    return undefined;
  }

  const names = plainNames(variables);
  const originalNames = new Map([...names].map(([variable, name]) => [name, variable]));

  try {
    // @types/mathjs leaves out the numerator and denominator of the detailed result
    const { numerator, denominator } = numeric.rationalize(
      renameVariables(expr, names).toString(),
      {},
      true
    ) as unknown as {
      numerator: MathNode;
      denominator: MathNode | null;
    };

    return denominator ? renameVariables(numerator, originalNames) : undefined;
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

  const firstNumerator = getNumerator(firstExpression, variables);
  const secondNumerator = getNumerator(secondExpression, variables);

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

// numbers, not variables; NaN stands for an indeterminate result
const CONSTANTS = new Set(['pi', 'Infinity', 'NaN']);

// the names of the variables, sorted: every symbol but a function's name and the constants above,
// whatever its length. A longer name such as theta, text{cm} or f^{-1} is a variable as x is; left
// out, it was missing from the comparison of two equations, so x=7\theta equalled x=5\theta (PIE-1848).
export const getVariables = (equation: MathNode) => {
  const variableNames = new Set<string>();

  equation.traverse(({ isSymbolNode, name }, path) => {
    if (isSymbolNode && name !== undefined && path !== 'fn' && !CONSTANTS.has(name)) {
      variableNames.add(name);
    }
  });

  return [...variableNames].sort();
};

// the coefficients of an expression that rationalize can't read because of its leading minus, as in
// -(x(x+3)), which is how x(x+3)<0 is compared: read from its opposite, with their signs turned back
const getCoefficientsFromOpposite = (expr: MathNode): number[] | undefined => {
  const opposite = new m.OperatorNode('-', 'unaryMinus', [
    renameVariables(expr, plainNames(getVariables(expr))),
  ]);

  try {
    // @types/mathjs leaves out the coefficients of the detailed result
    const { coefficients } = numeric.rationalize(opposite.toString(), {}, true) as unknown as {
      coefficients: number[];
    };
    return coefficients.map((coefficient) => 0 - coefficient);
  } catch {
    return undefined;
  }
};

export const getCoefficients = (equation: MathNode, isInequality: boolean) => {
  // coefficients will be determined if equation has only one variable

  try {
    const rationalizedEquation = m.rationalize(equation, {}, true);

    let coefficients = rationalizedEquation.coefficients;
    let allNegatives = coefficients.every((coefficient: number) => coefficient < 0);

    // -x-3=0 is x+3=0, but -x-3>0 is x+3<0: multiplying by -1 reverses an inequality (PIE-1848)
    return allNegatives && !isInequality
      ? coefficients.map((coefficient: number) => Math.abs(coefficient))
      : coefficients;
  } catch {
    // an inequality needs its sign, which the rules below can lose (PIE-1848)
    const coefficients = isInequality ? getCoefficientsFromOpposite(equation) : undefined;
    if (coefficients) {
      return coefficients;
    }

    // rationalize may fail if variable is isolated in a fraction
    // we give it another try to rationalize after applying a new round of simplify to separate the variable
    equation = m.simplify(
      equation,
      isInequality ? [...COEFFICIENT_RULES] : [...EQUATION_COEFFICIENT_RULES]
    );

    try {
      const rationalizedEquation = m.rationalize(equation, {}, true);
      return rationalizedEquation.coefficients;
    } catch {}
  }

  return [1, 0];
};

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
