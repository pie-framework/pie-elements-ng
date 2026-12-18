import { mathjs } from '../mathjs.js';
import { simplify } from '../symbolic/simplify.js';
import { spendOnWidth, WorkBudgetExceeded, withWorkBudget } from '../symbolic/work-budget.js';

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

  it('counts the splits of a wide sum and product', () => {
    // as the converter writes them: one node with all the terms or factors
    const wide = (operator: string, fn: string, n: number) =>
      new mathjs.OperatorNode(
        operator,
        fn,
        Array.from({ length: n }, (_, i) => new mathjs.SymbolNode(`x${i}`))
      );

    expect(() => withWorkBudget(1000, () => spendOnWidth(wide('+', 'add', 30)))).toThrow(
      WorkBudgetExceeded
    );
    expect(() => withWorkBudget(1000, () => spendOnWidth(wide('*', 'multiply', 30)))).toThrow(
      WorkBudgetExceeded
    );
    expect(() => withWorkBudget(100_000, () => spendOnWidth(wide('+', 'add', 6)))).not.toThrow();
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

  it('passes on an error that is not the budget', () => {
    expect(() =>
      withWorkBudget(1000, () => {
        throw new TypeError('not the budget');
      })
    ).toThrow(TypeError);
  });
});
