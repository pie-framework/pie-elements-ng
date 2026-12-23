import { logger } from '../log.js';
import { mathjs, numeric, numericText } from '../mathjs.js';
import type { MathNode } from 'mathjs';
import { sort } from '../node-sort.js';
import { simplify } from './simplify.js';
import { compareEquations } from './compare-equations.js';
import { compareCompoundInequations } from './compare-compound-inequations.js';
import {
  denominatorFactors,
  hasVariableDenominator,
  hasVariableExponentOfSum,
  haveSameDenominatorZeros,
  isTooLargeToExpand,
} from './expansion.js';
import {
  areEquationsNumericallyEquivalent,
  areNumericallyEquivalent,
  getVariables,
  haveSameDomain,
  haveSameElements,
  sampledConstant,
  valueAt,
} from './utils.js';
import {
  type Multiple,
  type Polynomial,
  type Rational,
  type Root,
  multipleOf,
  rationalValue,
  samePolynomial,
  scaledKey,
  toLaurentPolynomial,
  toPolynomial,
  withRootsReduced,
} from './polynomial.js';
import { isMathEqual as isLiteralEqual } from '../literal/index.js';
import { WorkBudgetExceeded, withWorkBudget } from './work-budget.js';

const m: any = mathjs;
const log = logger('mv:symbolic');
const { rationalize } = mathjs;

// The work a comparison may do, in the units of work-budget.ts: between 100 and 320 ms of CPU time.
// The costliest fixture comparison needs a sixth of it. An answer that needs more is compared as given,
// as `isMathEqual` describes: an equation with a polynomial of 9 terms on a side can need more. Terms
// that are numbers cost little, as simplify drops zeros and adds up numbers before the costly steps.
const WORK_BUDGET = 250_000;

// The work for a pair far apart in size, as a short answer and a long one. Such a pair is rarely equal
// and takes much more work than a close pair, so it gets a tenth of the budget (see `lopsided`). The
// costliest fixture pair of this kind, x + 3 > 0 against the sum of six fractions in x, needs nearly
// nine tenths of that.
const LOPSIDED_WORK_BUDGET = WORK_BUDGET / 10;

// A step that fails is skipped by the catch blocks below, but a budget that ran out is not a step that
// failed: the comparison stops there.
const skipFailure = (error: unknown) => {
  if (error instanceof WorkBudgetExceeded) {
    throw error;
  }
};

// an angle counts as k quarter turns (90°, 180°, ...) only when it is one up to floating-point error,
// which keeps angles that are only close, like 89.9999°, 1.5708 or 9090.001°, from being matched
const ANGLE_TOLERANCE = 1e-9;

// tolerances for floating-point noise from trig functions, pi and angle conversions (PIE-905);
// the noise grows with the angle, e.g. sin(2pi) = -2.4e-16, sin(200pi) = 3.9e-15, tan(36045°) - 1 = -5.4e-14,
// so a value is accepted only when it agrees with the target to about 13 significant digits
const RELATIVE_EPSILON = 1e-13;
// floor for comparisons with 0, where a relative tolerance alone would require an exact match;
// it covers residues such as sin(200pi) and cos(100.5pi) while still rejecting 0 vs 0.0000000000001
const ABSOLUTE_EPSILON = 1e-14;

const hasSymbol = (node: MathNode, matches: (name: string) => boolean) => {
  let found = false;

  // the name of a function such as sqrt is a symbol too, under the path "fn"
  node.traverse((n: any, path: string) => {
    found = found || (n.isSymbolNode && path !== 'fn' && matches(n.name));
  });

  return found;
};

// evaluates a constant expression as a plain number, undefined if it has variables;
// any symbol other than pi and Infinity is a variable, even names mathjs knows as constants such as e, E or phi
const evaluateNumber = (node: MathNode): number | undefined => {
  if (hasSymbol(node, (name) => name !== 'pi' && name !== 'Infinity')) {
    return undefined;
  }

  try {
    const value = numeric.evaluate(numericText(node));
    return typeof value === 'number' ? value : undefined;
  } catch {
    return undefined;
  }
};

// returns k when the constant angle is (within tolerance) a multiple k of pi/2
const quarterTurns = (angle: MathNode): number | undefined => {
  const value = evaluateNumber(angle);

  if (value === undefined || !isFinite(value)) {
    return undefined;
  }

  const turns = value / (Math.PI / 2);
  const k = Math.round(turns);

  return Math.abs(turns - k) <= ANGLE_TOLERANCE * Math.max(1, Math.abs(k)) ? k : undefined;
};

// replace trigonometric functions evaluated at an angle where they are zero or undefined
// with their exact value, so that tan(90°) becomes Infinity instead of a large finite number
const snapTrigonometricValues = (node: MathNode) => {
  let changed = false;

  const r: MathNode | any = node.transform((n: any) => {
    if (!n.isFunctionNode || n.args?.length !== 1) {
      return n;
    }

    const k = quarterTurns(n.args[0]);

    if (k === undefined) {
      return n;
    }

    const odd = Math.abs(k) % 2 === 1;
    let snapped = n;

    switch (n.fn.name) {
      case 'sin':
        snapped = odd ? n : new m.ConstantNode(0);
        break;
      case 'cos':
        snapped = odd ? new m.ConstantNode(0) : n;
        break;
      case 'tan':
        snapped = odd ? new m.SymbolNode('Infinity') : new m.ConstantNode(0);
        break;
      case 'cot':
        snapped = odd ? new m.ConstantNode(0) : new m.SymbolNode('Infinity');
        break;
      case 'sec':
        snapped = odd ? new m.SymbolNode('Infinity') : n;
        break;
      case 'csc':
        snapped = odd ? n : new m.SymbolNode('Infinity');
        break;
    }

    changed = changed || snapped !== n;

    return snapped;
  });

  // keep the original node when nothing was replaced, later steps rely on its identity
  return { r: changed ? r : node, changed };
};

// expand is false when either side of a comparison is too large for rationalize to multiply out, and
// normalize sets skipped when it leaves a node unexpanded for that reason (PIE-1532)
type Expansion = { expand: boolean; skipped: boolean };

const normalize = (
  a: string | MathNode | any,
  expansion: Expansion = { expand: true, skipped: false }
) => {
  const snapped = snapTrigonometricValues(a);
  let r: string | MathNode | any = snapped.r;
  // whether this side was left unexpanded
  let unexpanded = !expansion.expand;

  // simplify and rationalize treat Infinity as a variable (1 / Infinity + 3 becomes (1 + 3 * Infinity) / Infinity)
  // and keep the sign of a division by zero, so a constant expression with an Infinity or a division by zero is evaluated before it is normalized;
  // other constant expressions keep their exact value, such as 1/3 in sin(0) + 1/3
  const snappedValue = snapped.changed ? evaluateNumber(r) : undefined;
  const valueWithSnappedTrigonometry =
    snappedValue !== undefined &&
    (!isFinite(snappedValue) || hasSymbol(r, (name) => name === 'Infinity'))
      ? snappedValue
      : undefined;
  let onlyConstant = true;
  let containsFunctionNode = false;
  let containsArrayNode = false;
  let pi = false;
  let containsInverseFlag = false;

  r.traverse((node: any) => {
    if (node.isArrayNode) {
      containsArrayNode = true;
      node.items = node.items.map((item: any) => simplify(item));
    }

    if (node.isSymbolNode) {
      pi = pi || node.name === 'pi';
      containsInverseFlag = containsInverseFlag || node.name === 'f^{-1}';
    }
  });

  if (r.args) {
    r.args = r.args.map((arg: any) => {
      if (!arg.isFunctionNode && !arg.isArrayNode && !containsInverseFlag && !pi) {
        try {
          arg = simplify(arg);
        } catch (error) {
          skipFailure(error);
        }
      }

      containsFunctionNode = containsFunctionNode || arg.isFunctionNode;

      onlyConstant = onlyConstant && !!arg.isConstantNode;

      return arg;
    });

    if (expansion.expand && (containsFunctionNode || containsInverseFlag)) {
      r.args = r.args.map((arg: any) => {
        if (!arg.isFunctionNode && !arg.isArrayNode) {
          try {
            // checked after simplify, which can turn an exponent such as 8+0x into 8
            const simplified = simplify(arg);
            if (isTooLargeToExpand(simplified)) {
              unexpanded = true;
              expansion.skipped = true;
            } else {
              arg = rationalize(simplified, {}, true).expression;
            }
          } catch (error) {
            skipFailure(error);
          }
        }

        return arg;
      });
    }
  }

  if (expansion.expand && r.fn !== 'equal') {
    try {
      onlyConstant = false;
      // checked again here: the arguments were simplified above
      if (isTooLargeToExpand(r)) {
        unexpanded = true;
        expansion.skipped = true;
      } else {
        r = rationalize(r, {}, true).expression;
      }
    } catch (error) {
      skipFailure(error);
    }
  }

  if (r.conditionals && r.params) {
    r.params = r.params.map((param: any) => sort(simplify(param)));
  }

  // rationalize multiplies a quotient out before simplify sees it, so simplify never cancels a factor such
  // as x-1 in (x-1)(x+1)^8/(x-1): an unexpanded quotient must not be cancelled either, since whether
  // a removable hole matches is an open decision (PIE-1465)
  const keepsQuotient = unexpanded && isPlainExpression(r) && hasVariableDenominator(r);

  if (!containsArrayNode && !onlyConstant && !keepsQuotient) {
    // overcome TypeError
    try {
      r = simplify(r);
    } catch (error) {
      skipFailure(error);
    }
  }

  log('[normalize] input: ', a.toString(), 'output: ', r.toString());

  // an undefined value has no sign, so -tan(90°) and -1/cos(90°) are Infinity as well;
  // an indeterminate result such as tan(90°) - tan(90°) or 0 * tan(90°) is NaN and must not simplify to a number
  if (valueWithSnappedTrigonometry !== undefined) {
    r = isNaN(valueWithSnappedTrigonometry)
      ? new m.SymbolNode('NaN')
      : isFinite(valueWithSnappedTrigonometry)
        ? new m.ConstantNode(valueWithSnappedTrigonometry)
        : new m.SymbolNode('Infinity');
  }

  if (r.toString() === 'Infinity') {
    r = new m.SymbolNode('Infinity');
  }

  return r;
};

// numeric value of an expression without variables, such as 5, -5 or -1/2; undefined for anything else
const constantValue = (node: any): number | undefined => {
  if (node.filter((n: any) => n.isSymbolNode).length > 0) {
    return undefined;
  }

  try {
    const result = node.evaluate();

    // equations and inequalities without variables evaluate to booleans
    if (typeof result === 'boolean') {
      return undefined;
    }

    const value = +result;
    return Number.isFinite(value) ? value : undefined;
  } catch {
    return undefined;
  }
};

const areNearlyEqual = (a: number, b: number) =>
  Math.abs(a - b) < ABSOLUTE_EPSILON + RELATIVE_EPSILON * Math.max(Math.abs(a), Math.abs(b));

const isIndeterminate = (node: any) => node?.isSymbolNode && node.name === 'NaN';

const RELATIONS = ['equal', 'unequal', 'larger', 'largerEq', 'smaller', 'smallerEq'];

// an expression, not an equation, an inequality, a chain of them or a list
const isPlainExpression = (node: MathNode) =>
  !('conditionals' in node) &&
  !node.isRelationalNode &&
  !node.isArrayNode &&
  !RELATIONS.includes(node.fn ?? '');

// whether the values at sample points can decide: not an equation, an inequality or a list, and not a
// sum under a variable exponent, which sample points can't tell from its absolute value
const canBeSampled = (node: MathNode) => isPlainExpression(node) && !hasVariableExponentOfSum(node);

// whether an expression as given can be sampled. A value that is not defined, as tan(90°) is not, has
// no value at a sample point either, and normalize is what reads it as one: as given, tan(90°) is a
// large number that another large number can match.
const canBeSampledAsGiven = (node: MathNode) =>
  canBeSampled(node) && !snapTrigonometricValues(node).changed;

// whether two expressions have the same values at sample points, and the denominators are zero at the
// same values, so a removable hole still keeps two forms apart (PIE-1540)
const haveSameSampledValues = (
  a: MathNode,
  b: MathNode,
  tolerance?: number,
  variables = [...new Set([...getVariables(a), ...getVariables(b)])]
) => {
  return (
    areNumericallyEquivalent(a, b, variables, tolerance, { sameDomain: true }) &&
    haveSameDenominatorZeros(a, b, variables)
  );
};

// How close the values of two expressions must be, when the expressions are compared as given and
// not simplified first: they differ only by the rounding of the order the operations come in, so the
// tolerance is tight, which keeps a difference that is small next to large values from passing.
const AS_GIVEN_TOLERANCE = 1e-13;

// an equation, an inequality or a chain of them, not a list
const isRelation = (node: MathNode) => !isPlainExpression(node) && !node.isArrayNode;

// The number that tzn(2.5, 1), which ast-to-mathjs writes for 2.50, holds, and a square root as the
// power 1/2, as the parser writes any other root, such as \sqrt[3]{x}: normalize reads them so too.
const asNumbersAndPowers = (node: MathNode): MathNode =>
  node.transform((n: MathNode) => {
    if (!n.isFunctionNode || !n.args) {
      return n;
    }

    if (n.name === 'tzn' && n.args.length > 0) {
      return n.args[0];
    }

    if (n.name === 'sqrt' && n.args.length === 1) {
      const half = new m.OperatorNode('/', 'divide', [
        new m.ConstantNode(1),
        new m.ConstantNode(2),
      ]);
      return new m.OperatorNode('^', 'pow', [asNumbersAndPowers(n.args[0]), half]);
    }

    return n;
  });

// An equation or a two-sided inequality as `difference fn 0`, with the left side less the right one as
// given, and its numbers and roots as asNumbersAndPowers reads them. < and ≤ are turned around into >
// and ≥, as sort turns them. Undefined for a chain.
const asDifference = (node: MathNode): { fn: string; difference: MathNode } | undefined => {
  const relation = node.isOperatorNode ? String(node.fn) : '';

  if (node.args?.length !== 2 || !RELATIONS.includes(relation)) {
    return undefined;
  }

  const turned = relation === 'smaller' || relation === 'smallerEq';
  const [left, right] = turned ? [node.args[1], node.args[0]] : node.args;
  const fn = turned ? (relation === 'smaller' ? 'larger' : 'largerEq') : relation;

  return {
    fn,
    difference: asNumbersAndPowers(new m.OperatorNode('-', 'subtract', [left, right])),
  };
};

// The degree a relation compared as given is multiplied out to: any whose exponents stay exact, since
// compareEquations reads the coefficients of a polynomial of any degree. The number of terms and of
// steps of toPolynomial still bound the work.
const RELATION_MAX_DEGREE = Number.MAX_SAFE_INTEGER;

// symbols of more than one letter that stand for a number
const NUMBER_SYMBOLS = ['pi'];

// symbols that hold no number a variable could take
const NOT_A_PART = ['Infinity', 'NaN'];

/**
 * The variables of expressions as given: their single letters, as getVariables reads them, and each
 * symbol of more than one letter that stands for one, as \theta and \phi, which values at sample
 * points must not read as the constants mathjs gives some of them. Not \pi, nor a function's name.
 */
const variablesOf = (...nodes: MathNode[]) => {
  const names = new Set(nodes.flatMap((node) => getVariables(node)));

  for (const node of nodes) {
    node.traverse((n: MathNode, path: string, parent: MathNode) => {
      const name = n.isSymbolNode ? n.name : undefined;

      if (
        name &&
        name.length > 1 &&
        !NUMBER_SYMBOLS.includes(name) &&
        !NOT_A_PART.includes(name) &&
        !(parent?.isFunctionNode && path === 'fn')
      ) {
        names.add(name);
      }
    });
  }

  return [...names].sort();
};

// whether p is a multiple of q that keeps the solutions of an equation, or of an inequality when
// `inequality` is set: by a number, positive for an inequality, and in two variables also by a power of
// each variable up to the second, an even one for an inequality, as compareEquations allows there. Of
// the parts of withPartsAsVariables, past the `size` variables, only a positive number, as \pi or
// \sqrt{2}, may be a factor: the other parts are not numbers.
const isAllowedMultiple = (
  multiple: Multiple,
  inequality: boolean,
  { size, count, positive = [] }: { size: number; count: number; positive?: boolean[] }
) =>
  (!inequality || multiple.positive) &&
  multiple.exponents.every((e, i) =>
    i < size
      ? (count === 2 ? Math.abs(e) <= 2 : e === 0) && (!inequality || e % 2 === 0)
      : e === 0 || !!positive[i]
  );

// whether a polynomial has a term in which one of the variables marked in `varies` has an exponent
const variesWith = (p: Polynomial, varies: boolean[]) =>
  [...p.values()].some(({ exponents }) => exponents.some((e, i) => e !== 0 && varies[i]));

// the indices of the variables a polynomial has a term with
const usedVariables = (p: Polynomial) => {
  const used = new Set<number>();
  p.forEach(({ exponents }) => {
    exponents.forEach((e, i) => {
      if (e !== 0) {
        used.add(i);
      }
    });
  });
  return [...used].sort((i, j) => i - j);
};

const hasList = (node: MathNode) => node.filter((n) => !!n.isArrayNode).length > 0;

const hasFunction = (node: MathNode) => node.filter((n) => !!n.isFunctionNode).length > 0;

// a value that is not defined, as tan(90°), which is not equal even to itself
const hasUndefinedValue = (node: MathNode) =>
  snapTrigonometricValues(node).r.filter((n: MathNode) => !!n.isSymbolNode && n.name === 'Infinity')
    .length > 0;

// a power with a variable in its exponent, as 2^{x}
const hasVariableExponent = (node: MathNode) =>
  node.filter(
    (n) =>
      !!n.isOperatorNode && n.fn === 'pow' && !!n.args?.[1] && getVariables(n.args[1]).length > 0
  ).length > 0;

// the value of an expression without variables, when it is a real number
const numberValue = (node: MathNode): number | undefined => {
  try {
    const value = numeric.evaluate(numericText(node));
    return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
  } catch {
    return undefined;
  }
};

// n as s^k times t, with no k-th power of a prime below 1000 left in t: [s, t]
const withPowersTakenOut = (n: number, k: number): [number, number] => {
  let [s, t] = [1, n];

  for (let p = 2; p < 1000 && p ** k <= t; p++) {
    while (t % p ** k === 0) {
      t /= p ** k;
      s *= p;
    }
  }

  return [s, t];
};

/**
 * The nodes with each part that a Laurent polynomial can't hold as a variable of its own, the same
 * one wherever the part is the same, so that two relations are compared exactly with such parts in
 * them, which values at sample points can't do next to a large number.
 *
 * A Laurent polynomial holds a number or a single term in a denominator and a negative power of one,
 * as in 2/x, 2·1/x and 2x^{-1}. A sum in a denominator, or under a negative power, is a number times
 * a part of its own, keyed by the sum that number divides: 2/(x+1), 2(x+1)^{-1} and 4/(2x+2) are 2
 * times the part for 1/(x+1). A factor that cancels against such a part doesn't cancel, so a removable
 * hole, as in (x+1)^2/(x+1), still keeps two forms apart, as normalize keeps them. A power with a
 * fractional or a variable exponent is a part of its own, keyed by its base and the size of its
 * exponent, and one with a negative exponent is 1 over that part: x^{0.5} is x^{1/2}, x^{-0.5} is
 * 1/x^{0.5} and 2^{-x} is 1/2^{x}. A base that is a number or a polynomial is keyed by its value, so
 * (1.5)^t is (1+0.5)^t. A root of a positive number is a number times a root of a whole number that
 * is no power, whose powers `convert` brings below its degree: \sqrt{4} is 2, \sqrt{8} is 2\sqrt{2},
 * and \sqrt{2}\sqrt{2} is 2. A function is a part of its own, keyed by its name and its arguments, and
 * so is \pi.
 *
 * `varies` tells, for each variable and part, whether its value changes with the variables: a part
 * with a variable in it, as 1/(x+1), does, and \pi doesn't. `positive` tells whether a part that
 * doesn't is a positive number, as \pi and \sqrt{2} are.
 */
const withPartsAsVariables = (nodes: MathNode[], variables: string[]) => {
  const parts = new Map<string, string>();
  const known = new Map<string, { varies: boolean; positive: boolean; opaque: boolean }>(
    variables.map((name) => [name, { varies: true, positive: false, opaque: false }])
  );
  const roots = new Map<string, { radicand: number; degree: number }>();
  const names = () => [...variables, ...parts.values()];

  const varies = (node: MathNode) =>
    node.filter((n) => !!n.isSymbolNode && !!known.get(n.name ?? '')?.varies).length > 0;

  // `of` is the part with the parts below it, and `given` the part as given, its value read from it.
  // A function's value, as cos(60°) = 1/2, is one that the exact comparison can't see.
  const part = (key: string, of: MathNode, given: MathNode, opaque = false): MathNode => {
    if (!parts.has(key)) {
      // not a name the parser gives a variable, which is a letter or a word
      const name = `#${parts.size}`;
      parts.set(key, name);
      const changes = varies(of);
      const value = changes ? undefined : numberValue(given);
      // a value that rounding can make positive, as sin(\pi) is, has no sign that is known
      known.set(name, {
        varies: changes,
        positive: value !== undefined && value > 1e-12,
        opaque:
          opaque ||
          of.filter((n) => !!n.isSymbolNode && !!known.get(n.name ?? '')?.opaque).length > 0,
      });
    }
    return new m.SymbolNode(parts.get(key));
  };

  const root = (radicand: number, degree: number): MathNode => {
    const key = `root ${radicand} ${degree}`;

    if (!parts.has(key)) {
      const name = `#${parts.size}`;
      parts.set(key, name);
      known.set(name, { varies: false, positive: true, opaque: false });
      roots.set(name, { radicand, degree });
    }
    return new m.SymbolNode(parts.get(key));
  };

  // keyed by the sorted form, in which a list keeps the order of its items
  const textOf = (node: MathNode) => sortedForm(node).toString();
  const over = (numerator: MathNode, denominator: MathNode): MathNode =>
    new m.OperatorNode('/', 'divide', [numerator, denominator]);
  const power = (base: MathNode, exponent: number): MathNode =>
    new m.OperatorNode('^', 'pow', [base, new m.ConstantNode(exponent)]);
  // a number, zero included, or a single term, which a Laurent polynomial divides by
  const isSingleTerm = (node: MathNode) => (toLaurentPolynomial(node, names())?.size ?? 2) <= 1;

  // b^(n/k) for a positive number b = bn/bd: since b^(1/k) is (bn·bd^(k-1))^(1/k) / bd, it is a
  // number times a power of the root of a whole number that is no power. undefined past the safe
  // integers.
  const numberPower = ([bn, bd]: Rational, [n, k]: Rational): MathNode | undefined => {
    const radicand = bn * bd ** (k - 1);

    if (!Number.isSafeInteger(radicand)) {
      return undefined;
    }

    const [s, t] = withPowersTakenOut(radicand, k);
    const factor = power(over(new m.ConstantNode(s), new m.ConstantNode(bd)), n);
    return t === 1 ? factor : new m.OperatorNode('*', 'multiply', [factor, power(root(t, k), n)]);
  };

  // 1 over a denominator, factor by factor, as 1/(x(x+1)^2) is 1/x times the part for 1/(x+1), squared
  const reciprocal = (node: MathNode): MathNode => {
    if (node.isParenthesisNode && node.content) {
      return reciprocal(node.content);
    }

    const [first, second] = node.isOperatorNode && node.args ? node.args : [];

    if (node.fn === 'multiply' && node.args) {
      return new m.OperatorNode('*', 'multiply', node.args.map(reciprocal));
    }

    if (node.fn === 'unaryMinus' && first) {
      return new m.OperatorNode('-', 'unaryMinus', [reciprocal(first)]);
    }

    const exponent = node.fn === 'pow' && second ? rationalValue(second) : undefined;

    if (first && second && exponent && exponent[1] === 1 && exponent[0] > 0) {
      return new m.OperatorNode('^', 'pow', [reciprocal(first), second]);
    }

    if (isSingleTerm(node)) {
      return over(new m.ConstantNode(1), node);
    }

    const sum = toLaurentPolynomial(node, names());
    const scaled = sum && scaledKey(sum, names());

    if (!scaled) {
      return part(`1/(${textOf(node)})`, node, node);
    }

    const [n, d] = scaled.scale;
    return new m.OperatorNode('*', 'multiply', [
      over(new m.ConstantNode(d), new m.ConstantNode(n)),
      part(`1/(${scaled.key})`, node, node),
    ]);
  };

  // a base by its value when it is a number or a polynomial, so 1.5 and 1+0.5 are the same base
  const baseOf = (node: MathNode) => {
    const value = rationalValue(node);
    const sum = value ? undefined : toLaurentPolynomial(node, names());
    const scaled = sum && scaledKey(sum, names());
    return value
      ? value.join('/')
      : scaled
        ? `${scaled.scale.join('/')} (${scaled.key})`
        : textOf(node);
  };

  // the parts below a node first, so that a part keyed by its base names the parts in that base
  const replace = (node: MathNode): MathNode => {
    // a function of its arguments, the same part wherever the name and the arguments are the same
    if (node.isFunctionNode && node.args) {
      const args = node.args.map(replace);
      const of = new m.FunctionNode(node.fn, args);
      return part(`function ${node.name}(${args.map(textOf).join(', ')})`, of, node, true);
    }

    const n = node.map((child: MathNode) => replace(child));

    // a symbol of more than one letter that is no variable, as \pi, or f^{-1} in f^{-1}(x)
    if (n.isSymbolNode && n.name && !names().includes(n.name) && !NOT_A_PART.includes(n.name)) {
      return part(`symbol ${n.name}`, n, node);
    }

    if (!n.isOperatorNode || !n.args || (n.fn !== 'divide' && n.fn !== 'pow')) {
      return n;
    }

    const [first, second] = n.args;

    if (n.fn === 'divide') {
      return isSingleTerm(second)
        ? n
        : new m.OperatorNode('*', 'multiply', [first, reciprocal(second)]);
    }

    const exponent = rationalValue(second);

    if (exponent && exponent[1] === 1) {
      return exponent[0] >= 0 || isSingleTerm(first)
        ? n
        : new m.OperatorNode('^', 'pow', [reciprocal(first), new m.ConstantNode(-exponent[0])]);
    }

    const base = rationalValue(first);
    const reduced = exponent && base && base[0] > 0 ? numberPower(base, exponent) : undefined;

    if (reduced) {
      return reduced;
    }

    const negative = exponent
      ? exponent[0] < 0
      : !!second.isOperatorNode && second.fn === 'unaryMinus' && !!second.args?.[0];
    const size = exponent
      ? `${Math.abs(exponent[0])}/${exponent[1]}`
      : textOf(negative && second.args ? second.args[0] : second);
    const powerPart = part(`(${baseOf(first)})^(${size})`, n, node);

    return negative ? over(new m.ConstantNode(1), powerPart) : powerPart;
  };

  const replaced = nodes.map(replace);
  const all = names();
  const info = all.map(
    (name) => known.get(name) ?? { varies: true, positive: false, opaque: true }
  );
  const rootList: Root[] = [...roots].map(([name, r]) => ({ index: all.indexOf(name), ...r }));

  return {
    replaced,
    variables: all,
    varies: info.map(({ varies: changes }) => changes),
    positive: info.map(({ positive }) => positive),
    // a part the exact comparison can't see the value of: a function, or a part with one in it
    opaque: info.map(({ opaque }) => opaque),
    // as a Laurent polynomial in the variables and parts, with each root's powers below its degree
    convert: (node: MathNode): Polynomial | undefined => {
      const p = toLaurentPolynomial(node, all);
      return p && withRootsReduced(p, rootList);
    },
  };
};

const INEQUALITY_SIGNS = ['smaller', 'smallerEq', 'larger', 'largerEq'];

// a bound read exactly, as a numerator and a positive denominator
type ExactBound = { value: [bigint, bigint]; strict: boolean };

const compareValues = ([a, b]: [bigint, bigint], [c, d]: [bigint, bigint]) =>
  a * d === c * b ? 0 : a * d > c * b ? 1 : -1;

// the higher of two lower bounds, or the lower of two upper bounds; at the same value, the strict one
const tighterBound = (a: ExactBound | undefined, b: ExactBound, lower: boolean): ExactBound => {
  const order = a ? compareValues(b.value, a.value) : 1;
  return !a || (lower ? order > 0 : order < 0) || (order === 0 && b.strict) ? b : a;
};

const sameExactBound = (a?: ExactBound, b?: ExactBound) =>
  a === undefined || b === undefined
    ? a === b
    : compareValues(a.value, b.value) === 0 && a.strict === b.strict;

/**
 * The solutions of a chain of two inequalities whose sides less each other are linear in one variable,
 * read exactly, as `compareCompoundInequations` reads them: 1 < 2x + P - (P) < 10 is 1/2 < x < 5.
 * undefined for any other.
 */
const chainSolutionsAsGiven = (node: MathNode, variables: string[]) => {
  const { conditionals, params } = node as { conditionals?: string[]; params?: MathNode[] };

  if (
    !conditionals ||
    !params ||
    conditionals.length !== 2 ||
    params.length !== 3 ||
    !conditionals.every((sign) => INEQUALITY_SIGNS.includes(sign))
  ) {
    return undefined;
  }

  const solutions: { index?: number; lower?: ExactBound; upper?: ExactBound } = {};

  for (const [k, sign] of conditionals.entries()) {
    const difference = asNumbersAndPowers(
      new m.OperatorNode('-', 'subtract', [params[k], params[k + 1]])
    );
    // of any degree on the way, as terms that cancel can have one, and linear in the end
    const p = toPolynomial(difference, variables, { maxDegree: RELATION_MAX_DEGREE });
    let slope: Rational | undefined;
    let constant: Rational = [0, 1];

    for (const { exponents, coefficient } of p?.values() ?? []) {
      const index = exponents.findIndex((e) => e !== 0);

      if (index < 0) {
        constant = coefficient;
      } else if (
        exponents[index] !== 1 ||
        exponents.some((e, i) => i !== index && e !== 0) ||
        slope ||
        (solutions.index !== undefined && solutions.index !== index)
      ) {
        return undefined;
      } else {
        slope = coefficient;
        solutions.index = index;
      }
    }

    if (!p || !slope) {
      return undefined;
    }

    // the root of slope·x + constant, -constant/slope, with a positive denominator
    const [sn, sd] = slope.map(BigInt);
    const [cn, cd] = constant.map(BigInt);
    const [n, d] = [-cn * sd, cd * sn];
    const value: [bigint, bigint] = d < 0n ? [-n, -d] : [n, d];
    const lower = (sign === 'larger' || sign === 'largerEq') === sn > 0n;
    const bound = { value, strict: sign === 'larger' || sign === 'smaller' };
    const side = lower ? 'lower' : 'upper';
    solutions[side] = tighterBound(solutions[side], bound, lower);
  }

  return solutions;
};

// two chains of inequalities compared by their solutions, or undefined when they are not two chains
const compareChainsAsGiven = (a: MathNode, b: MathNode): boolean | undefined => {
  const isChain = (node: MathNode) =>
    Array.isArray((node as { conditionals?: unknown }).conditionals);

  if (!isChain(a) || !isChain(b)) {
    return undefined;
  }

  const variables = variablesOf(a, b);
  const [first, second] = [a, b].map((node) => chainSolutionsAsGiven(node, variables));

  return (
    !!first &&
    !!second &&
    first.index === second.index &&
    sameExactBound(first.lower, second.lower) &&
    sameExactBound(first.upper, second.upper)
  );
};

// the real zeros of a polynomial of degree 1 or 2 in one variable; undefined for any other
const realZeros = (p: Polynomial): number[] | undefined => {
  const coefficients = [0, 0, 0];

  for (const { exponents, coefficient } of p.values()) {
    const degree = exponents.reduce((total, e) => total + e, 0);

    if (degree > 2 || exponents.filter((e) => e !== 0).length > 1) {
      return undefined;
    }

    coefficients[degree] = coefficient[0] / coefficient[1];
  }

  const [c, b, a] = coefficients;

  if (a === 0) {
    return b === 0 ? undefined : [-c / b];
  }

  const discriminant = b * b - 4 * a * c;
  return discriminant < 0
    ? []
    : [(-b - Math.sqrt(discriminant)) / (2 * a), (-b + Math.sqrt(discriminant)) / (2 * a)];
};

/**
 * Whether one of two equations in one variable, as left side less right side, has a solution where
 * the other is not defined: a zero of a denominator of the other, which no sample point lands on.
 * (x^2 - 4)/(x - 2) = 4 is not defined at x = 2, where x = 2 holds, so the two have different
 * solutions, while x = 9 and 1/x = 1/9 have the same, as x = 0 solves neither. Only denominators of
 * degree 1 or 2 are read.
 */
const solvesWhereTheOtherIsUndefined = (a: MathNode, b: MathNode, variables: string[]) => {
  const [variable] = variables;

  // whether the left side and the right side of a difference are equal at x, up to rounding
  const holdsAt = (difference: MathNode, x: number) => {
    const [left, right] = difference.args ?? [];

    if (!left || !right) {
      return false;
    }

    const [l, r] = [left, right].map((side) => valueAt(side, { [variable]: x }));
    return (
      Number.isFinite(l) &&
      Number.isFinite(r) &&
      Math.abs(l - r) <= 1e-9 * Math.max(1, Math.abs(l), Math.abs(r))
    );
  };

  return [
    [a, b],
    [b, a],
  ].some(([undefinedIn, other]) =>
    denominatorFactors(undefinedIn).some((factor) => {
      const p = toPolynomial(factor, variables);
      return (p && realZeros(p))?.some((x) => holdsAt(other, x)) ?? false;
    })
  );
};

/**
 * Whether two relations are equal, read as given, for a pair that needs more work than its budget.
 *
 * Sorted, as `areEqual` sorts them, two relations of the same form match: the sides of an equation in
 * either order, an inequality written with < or >, and terms in another order. A chain of two
 * inequalities linear in one variable is compared by its solutions, read exactly. Otherwise an
 * equation or a two-sided inequality is compared by its left side less its right side, as
 * `compareEquations` compares them, and exactly first: as polynomials, which must be multiples, where
 * a variable may cancel in one, and otherwise as Laurent polynomials with the parts
 * `withPartsAsVariables` describes, so a fraction, a root or a power written another way still
 * matches, and a multiple may be by a positive number such as \pi. A left side less right side that is
 * a number, as in x + 1 = x, matches only the same number, as two whose sides are the same, as a = a
 * and 2a = 2a, match. With only numbers as parts and no variable under a fraction bar, the exact
 * comparison decides: values at sample points can't tell \pi x from 3.141592654x next to a large
 * polynomial. An equation in one variable, or a relation in two, that doesn't match so is compared at
 * sample points, where it may be a multiple of the other, as `compareEquations` finds by its values,
 * and where both must be real numbers at the same points. In three or more variables, or an
 * inequality in one, `compareEquations` matches only the same left side less right side, simplified,
 * so there the exact comparison decides, by a number; one with a variable exponent that doesn't match
 * so is compared at sample points, as `compareEquations` compares it. A square root is the power 1/2.
 * Anything else, as a ≠, a relation without variables or with a value that is not defined, or one
 * with a function that the exact comparison doesn't match, is compared by its form.
 */
const compareRelationsAsGiven = (a: MathNode, b: MathNode) => {
  // sort changes the nodes it is given, and the originals are read again below
  if (sort(a.cloneDeep()).equals(sort(b.cloneDeep()))) {
    return true;
  }

  const chains = compareChainsAsGiven(a, b);

  if (chains !== undefined) {
    return chains;
  }

  const first = asDifference(a);
  const second = asDifference(b);

  if (
    !first ||
    !second ||
    first.fn !== second.fn ||
    first.fn === 'unequal' ||
    [a, b].some(hasUndefinedValue)
  ) {
    return false;
  }

  const inequality = first.fn !== 'equal';
  const own = [first, second].map(({ difference }) => variablesOf(difference));
  const variables = variablesOf(first.difference, second.difference);
  const size = variables.length;

  // Without variables a relation states its numbers, so 4 = 4 is not 3 = 3, as normalize keeps them.
  if (size === 0) {
    return false;
  }

  // Values at sample points can't tell x + a from x + a + 1 when a is large, so a polynomial is
  // compared exactly, as compareEquations solves one.
  const [p, q] = [first, second].map(({ difference }) =>
    toPolynomial(difference, variables, { maxDegree: RELATION_MAX_DEGREE })
  );

  if (p && q) {
    const [pv, qv] = [p, q].map(usedVariables);

    // A relation whose left side less its right side is a number, as x + 1 = x, has no solutions, or
    // every number as one. compareEquations matches it only to one with the same number, not to
    // another number nor to a multiple by a variable: x + 630 = x is not x = x + 5.
    if (pv.length === 0 || qv.length === 0) {
      return samePolynomial(p, q);
    }

    // a variable that cancels, as y in y + x > y, is left out of the variables, as simplifying does
    const multiple = haveSameElements(pv, qv) ? multipleOf(p, q) : undefined;
    return (
      multiple !== undefined && isAllowedMultiple(multiple, inequality, { size, count: pv.length })
    );
  }

  // the symbolic mode solves neither a list nor, unless it is the same in both, a variable in one only
  if (
    [first, second].some(({ difference }) => hasList(difference)) ||
    !haveSameElements(own[0], own[1])
  ) {
    return false;
  }

  // The rest exactly too, with the parts of withPartsAsVariables, which values at sample points can't
  // do next to a large number, and terms that cancel make them read noise.
  const parts = withPartsAsVariables([first.difference, second.difference], variables);
  const [pl, ql] = parts.replaced.map(parts.convert);

  // Left side less right side a number in either, as it is above: the same number in both matches, as
  // for a = a and 2a = 2a, where it is 0 and the relations hold everywhere. A part such as \pi counts
  // as a number, and one with a variable in it, such as \sqrt{x}, doesn't.
  const constant = [pl, ql].map((r) => r !== undefined && !variesWith(r, parts.varies));

  if (constant.some(Boolean)) {
    return !!pl && !!ql && samePolynomial(pl, ql);
  }

  const multiple = pl && ql ? multipleOf(pl, ql) : undefined;

  if (
    multiple &&
    isAllowedMultiple(multiple, inequality, { size, count: size, positive: parts.positive })
  ) {
    return true;
  }

  // With numbers as the only parts, as \pi or \sqrt{2}, and no variable under a fraction bar, the
  // exact comparison decides: \pi x + P = 1 is not 3.141592654x + P = 1. Not with the value of a
  // function in it, as cos(60°), which only values at sample points see.
  const hasVaryingPart = (r: Polynomial) =>
    usedVariables(r).some((i) => i >= size && (parts.varies[i] || parts.opaque[i]));
  const hasDenominator = (r: Polynomial) =>
    [...r.values()].some(({ exponents }) => exponents.some((e, i) => i < size && e < 0));

  if (pl && ql && ![pl, ql].some(hasVaryingPart) && ![pl, ql].some(hasDenominator)) {
    return false;
  }

  // compareEquations compares no equation or inequality with a function at sample points
  if ([first, second].some(({ difference }) => hasFunction(difference))) {
    return false;
  }

  // Values at sample points can't tell a sum under a variable exponent, as in (x+1)^y, from its
  // absolute value, where the sum is negative and the power isn't real.
  if ([first, second].some(({ difference }) => hasVariableExponentOfSum(difference))) {
    return false;
  }

  // Two left sides less right sides that are numbers have proportional values, so that the values
  // match them as they would two multiples: they match only when they are the same number, as above.
  const values = [first, second].map(({ difference }) => sampledConstant(difference, variables));

  if (values.some((value) => value !== undefined)) {
    return (
      values[0] !== undefined && values[1] !== undefined && areNearlyEqual(values[0], values[1])
    );
  }

  // compareEquations finds a multiple by its values for an equation in one variable or a relation in
  // two, and a point where one side is a real number and the other isn't counts as a difference
  if (size === 2 || (size === 1 && !inequality)) {
    return (
      haveSameDomain(first.difference, second.difference, variables) &&
      // a solution where a denominator is zero is no solution, and no sample point lands on it:
      // (x^2 - 4)/(x - 2) = 4 has none, and is not x = 2
      (size === 2 ||
        !solvesWhereTheOtherIsUndefined(first.difference, second.difference, variables)) &&
      areEquationsNumericallyEquivalent(first.difference, second.difference, variables, {
        allowVariableFactor: size === 2,
        positiveOnly: inequality,
      })
    );
  }

  if (multiple) {
    return false;
  }

  // compareEquations compares a relation with a variable exponent by the values of its left side less
  // its right side, as it simplified it, and a part of its own keeps an equal form apart: 2^{x+1} is
  // 2·2^{x}
  return (
    [first, second].some(({ difference }) => hasVariableExponent(difference)) &&
    areNumericallyEquivalent(first.difference, second.difference, variables, AS_GIVEN_TOLERANCE, {
      sameDomain: true,
    })
  );
};

/**
 * Whether two plain expressions are equal, read as given, for a pair that needs more work than its
 * budget: sorted, as `areEqual` sorts them, then exactly, as Laurent polynomials with the parts
 * `withPartsAsVariables` describes, since values at sample points can't tell 1/3 from 0.333333333333,
 * x + a from x + a + 1, or \sqrt{2} from 1.41421356237, next to large values. An expression too large
 * to multiply out that matches so must have its denominators zero at the same values, as `areEqual`
 * compares it. Two that don't match so are compared at sample points when a part of them changes with
 * the variables, as \sqrt{x} or 2^{x} does, and when they can be: with only numbers as parts, the exact
 * comparison decides. A value that is not defined, as tan(90°), is equal to nothing.
 */
const compareExpressionsAsGiven = (a: MathNode, b: MathNode): boolean | undefined => {
  if ([a, b].some(hasUndefinedValue)) {
    return false;
  }

  // sort changes the nodes it is given, and the originals are read again below
  if (sort(a.cloneDeep()).equals(sort(b.cloneDeep()))) {
    return true;
  }

  const [first, second] = [a, b].map(asNumbersAndPowers);
  const variables = variablesOf(first, second);
  const parts = withPartsAsVariables([first, second], variables);
  const [p, q] = parts.replaced.map(parts.convert);

  if (p && q) {
    if (samePolynomial(p, q)) {
      return (
        ![first, second].some(isTooLargeToExpand) ||
        haveSameDenominatorZeros(first, second, variables)
      );
    }

    const needsValues = (i: number) =>
      i >= variables.length && (parts.varies[i] || parts.opaque[i]);

    if (!usedVariables(p).concat(usedVariables(q)).some(needsValues)) {
      return false;
    }
  }

  // and undecided when values can't decide either, as for a sum under a variable exponent
  return [a, b].every(canBeSampledAsGiven)
    ? haveSameSampledValues(first, second, AS_GIVEN_TOLERANCE, variables)
    : undefined;
};

/**
 * Whether two expressions are equal, within a budget of work.
 *
 * When simplifying them takes more than the budget allows, they are compared as given: a plain
 * expression as `compareExpressionsAsGiven` describes, an equation or an inequality as
 * `compareRelationsAsGiven` describes, and anything else, such as a list, by its form, as the literal
 * mode does without options, which never matches expressions that are not equal.
 *
 * `lopsided` is for a pair far apart in size, which gets a smaller budget.
 */
export const isMathEqual = (a: any, b: any, { lopsided = false } = {}) => {
  const budget = lopsided ? LOPSIDED_WORK_BUDGET : WORK_BUDGET;

  if (a?.isUnit && b?.isUnit) {
    try {
      return m.equal(a, b);
    } catch (e) {
      log('[isMathEqual] Error comparing units:', a?.toString?.(), b?.toString?.(), e);
      return false;
    }
  }

  if (a?.isUnit || b?.isUnit) {
    log('[isMathEqual] Mismatched unit comparison:', a?.toString?.(), b?.toString?.());
    return false;
  }

  // Two answers of the same form, typed with other spacing or brackets, are equal, and the work below
  // would only find that again: an equation of sines nested 40 deep used the whole budget before its
  // comparison by form matched it. A value that is not defined is not equal even to itself, so an
  // answer with one, such as tan(90°) - tan(90°), is compared below.
  if (a.equals(b) && !snapTrigonometricValues(a).changed) {
    return true;
  }

  // normalize changes the nodes it is given, and the values at sample points are read from these
  const originals: [MathNode, MathNode] = [a.cloneDeep(), b.cloneDeep()];

  try {
    return withWorkBudget(budget, () => areEqual(a, b, originals));
  } catch (error) {
    if (!(error instanceof WorkBudgetExceeded)) {
      throw error;
    }
  }

  log('[isMathEqual] over budget:', originals[0].toString(), '==?', originals[1].toString());

  try {
    // a list in an expression is compared by its form below, as it keeps the order of its items
    if (originals.every((node) => isPlainExpression(node) && !hasList(node))) {
      const equal = withWorkBudget(budget, () => compareExpressionsAsGiven(...originals));

      if (equal !== undefined) {
        return equal;
      }
    }

    if (originals.every(isRelation)) {
      return withWorkBudget(budget, () => compareRelationsAsGiven(...originals));
    }

    // The rest by its form, sorted: a list item by item, so that an ordered pair keeps its order. A
    // value that is not defined, as tan(90°), or that snapping it would change, is not taken as equal
    // to its form again, as at the start.
    if (originals.every((node) => !snapTrigonometricValues(node).changed)) {
      if (withWorkBudget(budget, () => sortedForm(originals[0]).equals(sortedForm(originals[1])))) {
        return true;
      }
    }
  } catch (error) {
    if (!(error instanceof WorkBudgetExceeded)) {
      throw error;
    }
  }

  return isLiteralEqual(originals[0], originals[1]);
};

// an expression sorted, as `areEqual` sorts it, and a list item by item, keeping their order, as an
// ordered pair keeps it. sort orders the items of a list too, so a list inside anything else, as the
// interval in brackets([1, 4]), leaves that thing as it is.
const sortedForm = (node: MathNode): MathNode => {
  const items = node.isArrayNode ? (node as { items?: MathNode[] }).items : undefined;

  if (items) {
    return new m.ArrayNode(items.map(sortedForm));
  }

  return hasList(node) ? node : sort(node.cloneDeep());
};

const areEqual = (a: any, b: any, originals: [MathNode, MathNode]) => {
  let as: MathNode;
  let bs: MathNode;

  // when either side is too large, neither is multiplied out, so that both keep a comparable form
  const expand = !isTooLargeToExpand(a) && !isTooLargeToExpand(b);
  const expansion: Expansion = { expand, skipped: !expand };

  // apply sort if we are not in a relationalNode
  as = a.conditionals ? normalize(a, expansion) : sort(normalize(a, expansion));

  bs = b.conditionals ? normalize(b, expansion) : sort(normalize(b, expansion));

  log('[isMathEqual]', as.toString(), '==?', bs.toString());

  // an indeterminate result such as tan(90°) - tan(90°) is not equal to anything, not even another indeterminate result
  if (isIndeterminate(as) || isIndeterminate(bs)) {
    return false;
  }

  const isSortingEnough = sort(a).equals(sort(b));
  const isTexEnough = as.toTex().trim() === bs.toTex().trim();

  let equality = isTexEnough || as.equals(bs) || isSortingEnough;

  if (equality) {
    return true;
  }

  // compare constant results numerically, allowing only for floating-point noise
  const aValue = constantValue(as);
  const bValue = constantValue(bs);

  if (aValue !== undefined && bValue !== undefined) {
    return areNearlyEqual(aValue, bValue);
  }

  // if both expressions are equations
  if (as.fn === 'equal' && bs.fn === 'equal') {
    return compareEquations(as, bs, false);
  }

  // if both expressions are inequalities treat greater sign as equal sign
  if (
    (as.fn === 'larger' && bs.fn === 'larger') ||
    (as.fn === 'largerEq' && bs.fn === 'largerEq')
  ) {
    // solving a 2 way inequality is the same as solving an equation, we can treat the greater sign as an equal sign
    // the difference is that solution should be plotted on a number line (or interval)
    // if we have the same signs and the same direction, the interval will always be the same, starting with the solution
    const strict = as.fn === 'larger';
    as.fn = 'equal';
    bs.fn = 'equal';
    as.op = '=';
    bs.op = '=';

    return compareEquations(as, bs, true, strict);
  }

  // check for compound inequalities/3-way inequalities
  if (
    //@ts-expect-error
    as?.conditionals?.length === bs?.conditionals?.length &&
    //@ts-expect-error
    as?.conditionals?.length === 2 &&
    //@ts-expect-error
    as?.conditionals?.toString() === bs?.conditionals?.toString()
  ) {
    const params = ['smaller', 'smallerEq', 'larger', 'largerEq', 'equal', 'unequal'];

    const paramsIncludedA = params.some((param) =>
      //@ts-expect-error
      as.conditionals.includes(param)
    );

    const paramsIncludedB = params.some((param) =>
      //@ts-expect-error
      bs.conditionals.includes(param)
    );

    if (paramsIncludedA && paramsIncludedB) {
      return compareCompoundInequations(as, bs);
    }
  }

  // not multiplied out, only their values can show that two expressions are equal, at points where
  // both sides are defined or neither is. With a variable denominator, the denominators must also be
  // zero at the same values, so a removable hole still keeps two forms apart (PIE-1540)
  if (expansion.skipped && [as, bs].every(canBeSampled)) {
    // The normalized forms can differ at a sample point by more than the tolerance although they are
    // equal, when terms of a high degree cancel, so the forms as given are read too.
    return (
      haveSameSampledValues(as, bs) ||
      (originals.every(canBeSampledAsGiven) &&
        haveSameSampledValues(...originals, AS_GIVEN_TOLERANCE))
    );
  }

  return equality;
};
