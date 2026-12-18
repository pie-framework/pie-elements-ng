import { mathjs } from '../mathjs.js';
import type { MathNode } from 'mathjs';
import {
  getVariables,
  haveSameElements,
  getRationalReading,
  isZeroAtZero,
  solveLinearEquation,
  transformEqualityInExpression,
  expressionsCanBeCompared,
  solveQuadraticEquation,
  hasSymbolicExponent,
  areNumericallyEquivalent,
  areEquationsNumericallyEquivalent,
} from './utils.js';
import { haveSameSolutions } from './sign-chart.js';

const m: any = mathjs;

// the sign of the coefficient of the highest power, 0 when every coefficient is 0
const leadingSign = (coefficients: unknown[]) => {
  const leading = [...coefficients].reverse().find((coefficient) => !m.isZero(coefficient));
  return leading === undefined ? 0 : m.isPositive(leading) ? 1 : -1;
};

// k when the coefficients of p are k times those of q, k not 0; undefined otherwise
const proportion = (p: unknown[], q: unknown[]): number | undefined => {
  const [a, b] = [p, q].map((coefficients) => coefficients.map(Number));
  const i = b.findIndex((coefficient) => coefficient !== 0);

  if (a.length !== b.length || i < 0 || a[i] === 0) {
    return undefined;
  }

  const k = a[i] / b[i];
  return a.every((c, j) => Math.abs(c - k * b[j]) <= 1e-12 * Math.max(1, Math.abs(c)))
    ? k
    : undefined;
};

// The sign a denominator in one variable keeps: 1 for none, or for one without real zeros and a
// positive leading coefficient, as x^2 + 1; -1 for one without real zeros and a negative one; 0 for
// one whose sign may change, as x - 1, or that can't be told.
const denominatorSign = (coefficients: number[] | undefined) => {
  if (!coefficients) {
    return 1;
  }

  if (coefficients.length === 3) {
    const [c, b, a] = coefficients;
    return b * b - 4 * a * c < 0 ? Math.sign(a) : 0;
  }

  return 0;
};

// `strict` tells, for two inequalities, whether their sign is > rather than ≥
export const compareEquations = (
  firstEquation: MathNode,
  secondEquation: MathNode,
  isInequality: boolean,
  strict = true
) => {
  let equivalence: boolean = false;

  if (expressionsCanBeCompared(firstEquation, secondEquation)) {
    let firstExpression = transformEqualityInExpression(firstEquation);
    let secondExpression = transformEqualityInExpression(secondEquation);

    if (firstExpression.equals(secondExpression)) {
      return true;
    }

    let firstEquationVariablesName = getVariables(firstExpression);
    let secondEquationVariablesName = getVariables(secondExpression);

    if (!haveSameElements(firstEquationVariablesName, secondEquationVariablesName)) {
      return false;
    }

    let firstEquationCoefficients!: number[];
    let secondEquationCoefficients!: number[];

    if (hasSymbolicExponent(firstExpression) || hasSymbolicExponent(secondExpression)) {
      const isEquivalent = areNumericallyEquivalent(
        firstExpression,
        secondExpression,
        firstEquationVariablesName
      );

      return isEquivalent;
    }

    // Both inequalities are left side less right side > 0 (or ≥ 0). With the same solutions of their
    // equations, they have the same solutions when their highest powers have coefficients of the same
    // sign: x + 3 > 0 and -x - 3 > 0 both solve x = -3, but on either side of it.
    let sameDirection = true;

    if (firstEquationVariablesName.length === 1) {
      const readings = [firstExpression, secondExpression].map((expression) =>
        getRationalReading(expression, isInequality)
      );
      firstEquationCoefficients = readings[0].coefficients;
      secondEquationCoefficients = readings[1].coefficients;

      if (isInequality) {
        // Read exactly, two inequalities of degree 2 or less whose zeros are fractions have the same
        // solutions when a sign chart says so: 1/x > 0 is x > 0, and (x+3)/(x-1) > 0 is not x + 3 > 0,
        // as the denominator turns the inequality where its sign changes.
        if (readings.every(({ exact }) => exact)) {
          const sign = strict ? 'larger' : 'largerEq';
          const same = haveSameSolutions(
            [{ numerator: readings[0].coefficients, denominator: readings[0].denominator, sign }],
            [{ numerator: readings[1].coefficients, denominator: readings[1].denominator, sign }]
          );

          if (same !== undefined) {
            return same;
          }
        }

        const [first, second] = readings.map(({ denominator }) => denominator);
        const [firstSign, secondSign] = [first, second].map(denominatorSign);

        // Otherwise two with a denominator whose sign changes have the same solutions when one
        // numerator is k times the other and one denominator j times the other, with k/j > 0.
        if (firstSign === 0 || secondSign === 0) {
          const k = proportion(firstEquationCoefficients, secondEquationCoefficients);
          const j = first && second ? proportion(first, second) : undefined;
          return k !== undefined && j !== undefined && k / j > 0;
        }

        // one that keeps its sign keeps the sign of the numerator, or turns it
        [firstEquationCoefficients, secondEquationCoefficients] = [
          firstEquationCoefficients.map((coefficient) => coefficient * firstSign),
          secondEquationCoefficients.map((coefficient) => coefficient * secondSign),
        ];
      }

      // if coefficients are equal, there is no need for further calculations => equations are equivalent
      if (haveSameElements(firstEquationCoefficients, secondEquationCoefficients)) {
        return true;
      }

      // nor when one list is a multiple of the other, positive for an inequality
      const multiple = proportion(firstEquationCoefficients, secondEquationCoefficients);

      if (multiple !== undefined && (!isInequality || multiple > 0)) {
        return true;
      }

      // The solvers below take a polynomial without a constant term, as x^2 - 3x, for its quotient by
      // x, which leaves out the solution x = 0: x^2 = 3x is not x = 3. Nor is an inequality divided by
      // its variable, whose sign it doesn't know: x^2 + 2x > 0 is not x + 2 > 0.
      if (
        isInequality
          ? firstEquationCoefficients.length !== secondEquationCoefficients.length
          : isZeroAtZero(firstExpression, firstEquationVariablesName[0]) !==
            isZeroAtZero(secondExpression, firstEquationVariablesName[0])
      ) {
        return false;
      }

      // read before the solvers below, which change the coefficient lists they are given
      sameDirection =
        !isInequality ||
        leadingSign(firstEquationCoefficients) === leadingSign(secondEquationCoefficients);

      // check for second-order polynomial equation such as ax^2 + bx + c = 0 where a is not zero
      if (
        (firstEquationCoefficients.length === 3 &&
          secondEquationCoefficients.length === 3 &&
          !isInequality &&
          firstEquationCoefficients[0] !== 0) ||
        (firstEquationCoefficients.length === 4 &&
          firstEquationCoefficients[0] === 0 &&
          secondEquationCoefficients[0] === 0)
      ) {
        if (!sameDirection) {
          return false;
        }

        if (firstEquationCoefficients[0] === 0) {
          firstEquationCoefficients = firstEquationCoefficients.splice(1, 3);
          secondEquationCoefficients = secondEquationCoefficients.splice(1, 3);
        }

        let rootsFirstEquation = solveQuadraticEquation(firstEquationCoefficients);

        let rootsSecondEquation = solveQuadraticEquation(secondEquationCoefficients);

        let firstRoot: any = m.complex(rootsFirstEquation);
        let secondRoot: any = m.complex(rootsSecondEquation);

        if (rootsFirstEquation[0].im === 0 && rootsFirstEquation[1].im === 0) {
          return (
            (firstRoot[0].equals(secondRoot[0]) && firstRoot[1].equals(secondRoot[1])) ||
            (firstRoot[0].equals(secondRoot[1]) && firstRoot[1].equals(secondRoot[0]))
          );
        }

        return (
          rootsFirstEquation[0].re === rootsSecondEquation[0].re &&
          rootsFirstEquation[1].re === rootsSecondEquation[1].re &&
          rootsFirstEquation[0].im.toFixed(13) === rootsSecondEquation[0].im.toFixed(13) &&
          rootsFirstEquation[1].im.toFixed(13) === rootsSecondEquation[1].im.toFixed(13)
        );
      }

      // if both equations are linear in one variable then we solve "x" for both. If x has the same value then equations are equivalent
      // solve linear equations
      const solutionForFirstEquation = solveLinearEquation(firstEquationCoefficients);
      const solutionForSecondEquation = solveLinearEquation(secondEquationCoefficients);

      equivalence =
        solutionForFirstEquation === solutionForSecondEquation &&
        solutionForFirstEquation !== undefined;

      // equations that are neither linear nor quadratic can't be solved above; compare them numerically instead
      if (
        !isInequality &&
        (solutionForFirstEquation === undefined || solutionForSecondEquation === undefined)
      ) {
        return areEquationsNumericallyEquivalent(
          firstExpression,
          secondExpression,
          firstEquationVariablesName
        );
      }
    }

    // equations in two variables describe the same curve when one is a multiple of the other;
    // checking a single value of x is not enough, and fails for equations that are not linear in y (PIE-443)
    // inequalities describe the same region only when the multiple is positive, since a negative one would flip the sign (PIE-1419)
    if (firstEquationVariablesName.length === 2) {
      return areEquationsNumericallyEquivalent(
        firstExpression,
        secondExpression,
        firstEquationVariablesName,
        { allowVariableFactor: true, positiveOnly: isInequality }
      );
    }

    // determine equivalence between 2-way inequalities in 1 variable:
    // we treat 2-way inequalities the same way as linear equations; we find out the solutions that solve the inequality then compare them
    // we have one distinct case, when multiplying both parts of an inequality with a negative number, the sign must change direction
    if (equivalence && isInequality) {
      return sameDirection;
    }
  }

  return equivalence;
};
