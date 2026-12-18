import { all, create, type MathNode } from 'mathjs';
import { mathjs } from '../mathjs.js';
import { simplify } from '../symbolic/simplify.js';
import { countWork, WorkBudgetExceeded, withWorkBudget } from '../symbolic/work-budget.js';

const nestedPowers = '(x+(x+(x+(x+1)^2)^2)^2)^2';
const nestedSines = (n: number) => `${'sin(x+'.repeat(n)}1${')'.repeat(n)}`;

describe('the work budget', () => {
  it('returns the result of work that fits in it', () => {
    expect(withWorkBudget(1000, () => simplify(mathjs.parse('x+x')).toString())).toBe('2 * x');
  });

  // These two guard the count itself: it relies on how mathjs does these things, so a mathjs that
  // does them another way leaves the budget unused, and these fail.
  it('counts the work of simplify', () => {
    const node = mathjs.parse(nestedPowers);
    expect(() => withWorkBudget(1000, () => simplify(node))).toThrow(WorkBudgetExceeded);
  });

  it('counts the work of writing an expression as latex', () => {
    const node = mathjs.parse(nestedSines(12));
    expect(() => withWorkBudget(1000, () => node.toTex())).toThrow(WorkBudgetExceeded);
  });

  // simplify tries each way to split the terms of a sum or the factors of a product, and matches each
  // split against the placeholders of its rules through toJSON: the work grows with the cube of their
  // number, and the count shows it. It drops zeros before it splits, so a sum padded with zeros is cheap.
  it('counts the splits of a wide sum and product', () => {
    // as the converter writes them: one node with all the terms or factors
    const wide = (operator: string, fn: string, terms: MathNode[]) =>
      new mathjs.OperatorNode(operator, fn, terms);
    const symbols = (n: number) =>
      Array.from({ length: n }, (_, i) => new mathjs.SymbolNode(`x${i}`));

    expect(() => withWorkBudget(10_000, () => simplify(wide('+', 'add', symbols(30))))).toThrow(
      WorkBudgetExceeded
    );
    expect(() =>
      withWorkBudget(10_000, () => simplify(wide('*', 'multiply', symbols(30))))
    ).toThrow(WorkBudgetExceeded);
    expect(() => withWorkBudget(1000, () => simplify(wide('+', 'add', symbols(6))))).not.toThrow();

    const zeros = [
      new mathjs.SymbolNode('x'),
      ...Array.from({ length: 30 }, () => new mathjs.ConstantNode(0)),
    ];
    expect(() => withWorkBudget(100, () => simplify(wide('+', 'add', zeros)))).not.toThrow();
  });

  it('is not hidden by code that catches the error and goes on', () => {
    const node = mathjs.parse(nestedSines(12));
    let reached = false;

    expect(() =>
      withWorkBudget(1000, () => {
        try {
          node.toTex();
        } catch {
          // a step that fails is skipped
        }
        reached = true;
      })
    ).toThrow(WorkBudgetExceeded);
    expect(reached).toBe(true);
  });

  it('limits nothing outside a budget, and after one', () => {
    const node = mathjs.parse(nestedSines(12));

    expect(() => withWorkBudget(1000, () => node.toTex())).toThrow(WorkBudgetExceeded);
    expect(node.toTex().length).toBeGreaterThan(0);
    expect(simplify(mathjs.parse('(x+(x+1)^2)^2')).toString().length).toBeGreaterThan(0);
  });

  // The count is set up when the library loads, in browsers without Object.hasOwn too (Chrome before
  // 93, Safari before 15.4), where the math-inline and math-templated controllers still run.
  it('counts the work of an instance without Object.hasOwn', () => {
    const hasOwn = Object.getOwnPropertyDescriptor(Object, 'hasOwn');
    Reflect.deleteProperty(Object, 'hasOwn');

    try {
      const instance = create(all);
      countWork(instance);
      const node = instance.parse(nestedSines(12));
      expect(() => withWorkBudget(1000, () => node.toTex())).toThrow(WorkBudgetExceeded);
    } finally {
      if (hasOwn) {
        Object.defineProperty(Object, 'hasOwn', hasOwn);
      }
    }
  });

  it('passes on an error that is not the budget', () => {
    expect(() =>
      withWorkBudget(1000, () => {
        throw new TypeError('not the budget');
      })
    ).toThrow(TypeError);
  });
});
