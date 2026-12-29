import { mathjs } from '../mathjs.js';
import type { MathNode } from 'mathjs';
import { hasVariableDenominator } from './expansion.js';
import {
  getVariables,
  haveSameElements,
  getCoefficients,
  solveLinearEquation,
  transformEqualityInExpression,
  expressionsCanBeCompared,
  solveQuadraticEquation,
  hasSymbolicExponent,
  areNumericallyEquivalent,
  areEquationsNumericallyEquivalent,
  haveProportionalValues,
} from './utils.js';

const m: any = mathjs;

// [0, b, a] is ax^2+bx; for an equation, ax^2 alone (b = 0) has only the root 0, as ax does.
// A constant such as 0.1+0.2-0.3 cancels only to rounding noise, so it counts as 0 here
const hasNoConstantTerm = ([c, b, a, ...rest]: number[], isInequality: boolean) =>
  rest.length === 0 &&
  a !== undefined &&
  Math.abs(c) <= 1e-13 * Math.max(Math.abs(b), Math.abs(a)) &&
  (isInequality || b !== 0);

// whether one list is a positive multiple of the other, each coefficient against its counterpart.
// Values at sample points can't tell: next to 1000000, a difference of 1 is lost in the tolerance
const arePositiveMultiples = (first: number[], second: number[]) => {
  const ratio = first[first.length - 1] / second[second.length - 1];

  return (
    ratio > 0 &&
    first.every((coefficient, i) => {
      const expected = ratio * second[i];
      return (
        Math.abs(coefficient - expected) <=
        1e-13 * Math.max(Math.abs(coefficient), Math.abs(expected))
      );
    })
  );
};

// noValueAtZero says, for each equation as it was written, whether it has no value at 0, as
// \frac{x^2}{2x}=1; normalize cancels x^3/x to x^2, so it is read before (PIE-1848)
export const compareEquations = (
  firstEquation: MathNode,
  secondEquation: MathNode,
  isInequality: boolean,
  noValueAtZero: [boolean, boolean] = [false, false]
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

    if (firstEquationVariablesName.length === 1) {
      firstEquationCoefficients = getCoefficients(firstExpression, isInequality);
      secondEquationCoefficients = getCoefficients(secondExpression, isInequality);

      // if coefficients are equal, there is no need for further calculations => equations are equivalent
      if (haveSameElements(firstEquationCoefficients, secondEquationCoefficients)) {
        return true;
      }

      // ax^2+bx=0 is solved below as ax+b=0, which drops its root 0, and ax^2+bx>0 is not ax+b>0.
      // That is right only when both sides have this shape (x^2=0 is still x=0), or for an equation
      // that has no value at 0, as \frac{x^2}{2x}=1, where 0 is no root to lose. A single side that
      // loses a root never matches, so x^2=x is not x=1 and x^2+x>0 is not x>-1 (PIE-1848)
      const losesRootZero = (coefficients: number[], hasNoValueAtZero: boolean) =>
        hasNoConstantTerm(coefficients, isInequality) && !hasNoValueAtZero;

      if (
        losesRootZero(firstEquationCoefficients, noValueAtZero[0]) !==
        losesRootZero(secondEquationCoefficients, noValueAtZero[1])
      ) {
        return false;
      }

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

      // two quadratic inequalities such as (x-1)(x+3)<0 and 2(x-1)(x+3)<0 have the same solutions when
      // one is a positive multiple of the other; without a constant term they are solved below. The
      // coefficients leave out a denominator such as the x of (x^2-4)/x, which only values show (PIE-1848)
      if (
        isInequality &&
        firstEquationCoefficients.length === 3 &&
        secondEquationCoefficients.length === 3 &&
        firstEquationCoefficients[0] !== 0 &&
        secondEquationCoefficients[0] !== 0
      ) {
        return (
          arePositiveMultiples(firstEquationCoefficients, secondEquationCoefficients) &&
          (![firstExpression, secondExpression].some(hasVariableDenominator) ||
            haveProportionalValues(firstExpression, secondExpression, firstEquationVariablesName, {
              positiveOnly: true,
            }))
        );
      }

      // the variable's coefficient, last in the list; read first, since solveLinearEquation shortens a list that starts with 0
      const firstLeading = firstEquationCoefficients[firstEquationCoefficients.length - 1];
      const secondLeading = secondEquationCoefficients[secondEquationCoefficients.length - 1];

      // if both equations are linear in one variable then we solve "x" for both. If x has the same value then equations are equivalent
      // solve linear equations
      const solutionForFirstEquation = solveLinearEquation(firstEquationCoefficients);
      const solutionForSecondEquation = solveLinearEquation(secondEquationCoefficients);

      equivalence =
        solutionForFirstEquation === solutionForSecondEquation &&
        solutionForFirstEquation !== undefined;

      // two inequalities with the same bound have the same solutions only when the variable's coefficients
      // have the same sign: x+3>0 is x>-3, but -x-3>0 is x<-3. Sign patterns of both coefficients missed
      // a bound of 0 or below, so x<-3 matched x>-3 (PIE-1465, fixed with PIE-1848)
      if (isInequality) {
        return (
          equivalence &&
          firstLeading !== undefined &&
          secondLeading !== undefined &&
          m.isPositive(firstLeading) === m.isPositive(secondLeading)
        );
      }

      // equations that are neither linear nor quadratic can't be solved above; compare them numerically instead
      if (solutionForFirstEquation === undefined || solutionForSecondEquation === undefined) {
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
  }

  return equivalence;
};
