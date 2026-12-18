import { all, create, type MathJsStatic, type MathNode } from 'mathjs';
import { countWork } from './symbolic/work-budget.js';

// mathjs types `create` as returning a Partial; `all` loads every function.
export const mathjs = create(all, { number: 'Fraction' }) as MathJsStatic & {
  replacer: (key: string, value: unknown) => unknown;
};

export const { parse } = mathjs;

export const replacer = mathjs.replacer;

// Plain floating-point instance, for values a Fraction cannot hold, such as pi or sample-point evaluations.
export const numeric = create(all) as MathJsStatic;

// Count the work on expression trees, which a comparison can limit (see work-budget.ts).
countWork(mathjs);
countWork(numeric);

// ast-to-mathjs writes a number with trailing zeros, such as 1.50, as tzn(1.5, 1);
// this rule drops the trailing zeros.
export const TRAILING_ZEROS_RULE = Object.freeze({ l: 'tzn(n1, n2)', r: 'n1' });

const isFraction = (value: unknown): value is { s: number; n: number; d: number } =>
  value !== null && typeof value === 'object' && 's' in value && 'n' in value && 'd' in value;

// A number in the text below is in brackets when it is a ratio or negative, and tzn(1.5, 1) is the 1.5
// it holds, which `numeric` doesn't know.
const asWritten = (node: MathNode, options: object): string | undefined => {
  if (node.isConstantNode) {
    if (isFraction(node.value)) {
      const { s, n, d } = node.value;
      return `(${s * n}/${d})`;
    }
    // without options, so that this handler isn't called on the node again
    return typeof node.value === 'number' && node.value < 0 ? `(${node.toString()})` : undefined;
  }

  if (node.isFunctionNode && node.name === 'tzn' && node.args?.[0]) {
    return `(${node.args[0].toString(options)})`;
  }

  return undefined;
};

/**
 * The node as text that `numeric` reads with the value the node has, as values at sample points and
 * the value of an angle or an exponent are read.
 *
 * The Fraction config prints a number as a ratio without brackets, so the node's own text can read as
 * another value: 2^x prints as 2/1 ^ x, which reads as 2, and x/0.5 as x / 1/2, which reads as x/2.
 */
export const numericText = (node: MathNode): string => node.toString({ handler: asWritten });
