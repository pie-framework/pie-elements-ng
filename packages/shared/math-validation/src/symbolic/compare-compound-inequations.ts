import { mathjs } from '../mathjs.js';
import type { MathNode } from 'mathjs';
import {
  expressionsCanBeCompared,
  haveSameElements,
  getVariables,
  transformEqualityInExpression,
  getCoefficients,
  getRationalReading,
  solveLinearEquation,
} from './utils.js';
import { haveSameSolutions, type Inequality } from './sign-chart.js';

const m: any = mathjs;

export type NodePair = {
  left: MathNode;
  right: MathNode;
};

export type Range = {
  min: number;
  max: number;
};

const operation = (signName: string) => {
  switch (signName) {
    case 'smaller':
      return '<';
    case 'smallerEq':
      return '<=';
    case 'larger':
      return '>';
    case 'largerEq':
      return '>=';
    case 'equal':
      return '==';
    case 'unequal':
      return '!=';
  }
};

// splitInequality takes in a RelationalNode with 2 conditionals and 3 params and returns 2 operatorNodes each containing a 2-way inequality
export const splitInequality = (compoundInequality: any): NodePair => ({
  left: new m.OperatorNode(
    operation(compoundInequality.conditionals[0]),
    compoundInequality.conditionals[0],
    [compoundInequality.params[0], compoundInequality.params[1]]
  ),
  right: new m.OperatorNode(
    operation(compoundInequality.conditionals[1]),
    compoundInequality.conditionals[1],
    [compoundInequality.params[1], compoundInequality.params[2]]
  ),
});

const solve = (inequality: MathNode) =>
  solveLinearEquation(getCoefficients(transformEqualityInExpression(inequality), true))!;

// the interval between the solutions of the two inequalities
export const getInterval = ({ left, right }: NodePair): Range => {
  const a = solve(right);
  const b = solve(left);

  return { min: Math.min(a, b), max: Math.max(a, b) };
};

const INEQUALITIES = ['smaller', 'smallerEq', 'larger', 'largerEq'];

export type Bound = { value: number; strict: boolean };

/** The solutions of a chain of inequalities: x above `lower` and below `upper`, either one absent. */
export type Solutions = { lower?: Bound; upper?: Bound };

/**
 * The solutions of a linear inequality in one variable, as the bound it puts on the variable. Its left
 * side less its right side is ax + b, so a > 0 makes ax + b > 0 the lower bound x > -b/a, and a < 0
 * the upper bound x < -b/a, as dividing by a negative number turns the sign. Undefined when it is not
 * linear in the variable, or has it in a denominator, whose sign turns it where it changes: 1/x < 1 is
 * x < 0 or x > 1.
 */
const boundOf = (inequality: MathNode): { lower: boolean; bound: Bound } | undefined => {
  const fn = (inequality as { fn?: string }).fn ?? '';
  const { coefficients, denominator } = getRationalReading(
    transformEqualityInExpression(inequality),
    true
  );

  if (coefficients?.length !== 2 || m.isZero(coefficients[1]) || denominator) {
    return undefined;
  }

  const larger = fn === 'larger' || fn === 'largerEq';
  const value = solveLinearEquation(coefficients);

  return value === undefined || !Number.isFinite(value)
    ? undefined
    : {
        lower: larger === m.isPositive(coefficients[1]),
        bound: { value, strict: fn === 'larger' || fn === 'smaller' },
      };
};

// the higher of two lower bounds, or the lower of two upper bounds; at the same value, the strict one
const tighter = (a: Bound | undefined, b: Bound, lower: boolean): Bound =>
  !a || (lower ? b.value > a.value : b.value < a.value) || (b.value === a.value && b.strict)
    ? b
    : a;

/** The solutions of a chain of linear inequalities in one variable, or undefined. */
export const getSolutions = ({ left, right }: NodePair): Solutions | undefined => {
  const solutions: Solutions = {};

  for (const inequality of [left, right]) {
    const half = boundOf(inequality);

    if (!half) {
      return undefined;
    }

    const side = half.lower ? 'lower' : 'upper';
    solutions[side] = tighter(solutions[side], half.bound, half.lower);
  }

  return solutions;
};

const sameBound = (a?: Bound, b?: Bound) =>
  a === undefined || b === undefined ? a === b : a.value === b.value && a.strict === b.strict;

export const compareCompoundInequations = (firstInequation: any, secondInequation: any) => {
  if (!expressionsCanBeCompared(firstInequation, secondInequation)) {
    return false;
  }

  const firstInequalityVariablesName = getVariables(firstInequation);
  const secondInequalityVariablesName = getVariables(secondInequation);

  if (
    !haveSameElements(firstInequalityVariablesName, secondInequalityVariablesName) &&
    firstInequalityVariablesName?.length === 1
  ) {
    return false;
  }

  const firstInequalities = splitInequality(firstInequation);
  const secondInequalities = splitInequality(secondInequation);

  // A chain of inequalities has the solutions between its bounds, each on the side of its root that
  // the sign of the inequality and of the coefficient of the variable give: 9 ≤ r ≤ -3 has none, and
  // is not -3 ≤ r ≤ 9.
  if (
    [firstInequation, secondInequation].every((inequation) =>
      inequation.conditionals?.every((conditional: string) => INEQUALITIES.includes(conditional))
    )
  ) {
    const first = getSolutions(firstInequalities);
    const second = getSolutions(secondInequalities);

    if (first && second) {
      return sameBound(first.lower, second.lower) && sameBound(first.upper, second.upper);
    }

    // a half that isn't linear, or has the variable in a denominator, is read from a sign chart, so
    // that 1 < 1/x < 2 is 1/2 < x < 1, and -1 < 1/x < 1 is not -1 < x < 1
    const read = ({ left, right }: NodePair) => {
      const halves = [left, right].map((half) => {
        const reading = getRationalReading(transformEqualityInExpression(half), true);
        const sign = (half as { fn?: string }).fn as Inequality['sign'];
        return reading.exact
          ? { numerator: reading.coefficients, denominator: reading.denominator, sign }
          : undefined;
      });
      return halves.every(Boolean) ? (halves as Inequality[]) : undefined;
    };
    const [a, b] = [firstInequalities, secondInequalities].map(read);

    return !!a && !!b && (haveSameSolutions(a, b) ?? false);
  }

  // a chain of equations: find out interval for its solution;
  // it does not matter whether we have an open, or half-open/half-close interval, the signs are already compared and at this point they match
  const firstInequalitiesSolution = getInterval(firstInequalities);
  const secondInequalitiesSolution = getInterval(secondInequalities);

  // if interval limits are the same for both inequalities then we can say that inequalities are equivalent
  return (
    firstInequalitiesSolution.min === secondInequalitiesSolution.min &&
    firstInequalitiesSolution.max === secondInequalitiesSolution.max
  );
};
